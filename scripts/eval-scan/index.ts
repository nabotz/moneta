import { writeFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { ScanResponse, type CatalogEntry } from '@moneta/shared';
import { loadCatalog } from '../../apps/proxy/src/catalog';
import { aliasesJson, themesJson } from '../../apps/proxy/src/data.generated';
import { handleScan } from '../../apps/proxy/src/scan';
import { createMatcher } from '../../apps/proxy/src/scan/matcher';
import { GEMINI_BASE_URL, VisionError, analyzePhoto } from '../../apps/proxy/src/scan/vision';
import { loadDataset } from './dataset';

type ResponseBody = ReturnType<typeof ScanResponse.parse>;
const models = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'] as const;
const latest = 'gemini-flash-lite-latest';
const prices: Record<string, { input: number; output: number }> = {
  'gemini-3.5-flash-lite': { input: 0.3, output: 2.5 },
  'gemini-3.1-flash-lite': { input: 0.25, output: 1.5 },
};

interface Row {
  id: string;
  expected: string[];
  target: 'company' | 'theme' | 'unmatched';
  returned: string[];
  fallback: string[];
  status: number;
  failure?: string;
  upstreamStatus?: number;
  latencyMs: number;
  pacingMs: number;
  requests: number;
  meteredRequests: number;
  input: number;
  output: number;
  returnedModel?: string;
  example?: ResponseBody;
  thresholdMatches?: Record<string, string[]>;
}

function summarize(rows: Row[], catalog: ReadonlyMap<string, CatalogEntry['type']>, requestedModel: string) {
  const positives = rows.filter(({ target }) => target === 'company');
  const negatives = rows.filter(({ target }) => target === 'unmatched');
  const themeTargets = rows.filter(({ target }) => target === 'theme');
  const successfulLatency = rows
    .filter(({ status }) => status === 200)
    .map(({ latencyMs }) => latencyMs)
    .sort((a, b) => a - b);
  const percentile = (p: number) => successfulLatency[Math.ceil(successfulLatency.length * p) - 1] ?? null;
  const hitsAt3 = (row: Row) => row.returned.slice(0, 3).filter((id) => row.expected.includes(id)).length;
  const average = (values: number[]) =>
    values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  const metered = rows.filter(({ requests, meteredRequests }) => requests > 0 && meteredRequests === requests);
  const costs = metered.flatMap((row) => {
    const rate = prices[requestedModel] ?? prices[row.returnedModel ?? ''];
    return rate ? [(row.input * rate.input + row.output * rate.output) / 1_000_000] : [];
  });

  return {
    scans: rows.length,
    successful: successfulLatency.length,
    branded: positives.length,
    noCatalogCompany: negatives.length,
    themeTargets: themeTargets.length,
    precisionAt3: average(positives.map((row) => hitsAt3(row) / 3)),
    precisionAt3Ceiling: average(positives.map((row) => Math.min(3, new Set(row.expected).size) / 3)),
    precisionAmongReturnedAt3: average(positives.map((row) => hitsAt3(row) / (Math.min(3, row.returned.length) || 1))),
    correctCompanyRate: average(positives.map((row) => Number(row.returned.some((id) => row.expected.includes(id))))),
    correctCompanyRateAll: average(
      rows.map((row) => Number(row.target === 'company' && row.returned.some((id) => row.expected.includes(id)))),
    ),
    noCompanyFallbackRate: average(
      negatives.map((row) => Number(row.returned.length === 0 && row.fallback.length > 0)),
    ),
    expectedThemeFallbackRate: average(
      themeTargets.map((row) => Number(row.fallback.some((id) => row.expected.includes(id)))),
    ),
    nonCatalogIds: rows.flatMap((row) => [...row.returned, ...row.fallback]).filter((id) => !catalog.has(id)).length,
    p50Ms: percentile(0.5),
    p95Ms: percentile(0.95),
    requests: rows.reduce((total, row) => total + row.requests, 0),
    meanPaidEquivalentUsd: average(costs),
    scansWithMeasuredCost: costs.length,
  };
}

async function main() {
  const { values } = parseArgs({
    options: {
      manifest: { type: 'string', default: 'data/eval/photos.json' },
      'photos-dir': { type: 'string', default: 'data/eval/photos' },
      review: { type: 'string' },
      inventory: { type: 'boolean' },
      ids: { type: 'string' },
      exclude: { type: 'string' },
      'check-thresholds': { type: 'boolean' },
      examples: { type: 'string' },
      output: { type: 'string' },
    },
  });
  const dataset = await loadDataset(values.manifest, values['photos-dir'], values.review);
  if (values.inventory) {
    const { photos: _photos, ...inventory } = dataset;
    await print(inventory, values.output);
    return;
  }
  if (!values.review)
    throw new EvalError('Live evaluation requires --review to bind each inspected scene to its JPEG hash.');
  const selected = values.ids?.split(',');
  const excluded = new Set(values.exclude?.split(','));
  const examples = new Set(values.examples?.split(','));
  const catalogEntries = loadCatalog();
  const catalog = new Map(catalogEntries.map(({ id, type }) => [id, type]));
  const thresholdMatchers = values['check-thresholds']
    ? [0.8, 0.88, 0.94, 1].map((threshold) => ({
        threshold,
        matcher: createMatcher(catalogEntries, aliasesJson, themesJson, threshold),
      }))
    : [];
  const exclusions = [...dataset.exclusions];
  const photos = dataset.photos.filter((photo) => {
    if (selected && !selected.includes(photo.id)) return false;
    if (excluded.has(photo.id)) {
      exclusions.push({ id: photo.id, reason: 'excluded in scene review' });
      return false;
    }
    const missingIds = photo.expectedAssetIds.filter((id) => !catalog.has(id));
    if (missingIds.length)
      exclusions.push({ id: photo.id, reason: `expected ids absent from catalog: ${missingIds.join(', ')}` });
    return missingIds.length === 0;
  });
  if (!photos.length)
    throw new EvalError(
      'No reviewed photos with catalog-valid labels. Generate the proxy data first with the existing embed script.',
    );
  const apiKey = process.env.VISION_API_KEY;
  if (!apiKey?.trim()) throw new EvalError('VISION_API_KEY is missing in this Node process.');

  let nextRequestAt = 0;
  const requestTimes: number[] = [];
  async function waitForSlot(signal?: AbortSignal | null) {
    const remaining = nextRequestAt - performance.now();
    if (remaining > 0) await delay(Math.ceil(remaining), undefined, { signal: signal ?? undefined });
  }
  async function pacedFetch(url: string | URL | Request, init?: RequestInit, afterWait?: (ms: number) => void) {
    if (url !== `${GEMINI_BASE_URL}/models` && url !== `${GEMINI_BASE_URL}/chat/completions`)
      throw new EvalError('Unexpected Gemini endpoint.');
    const waitStart = performance.now();
    await waitForSlot(init?.signal);
    init?.signal?.throwIfAborted();
    const now = performance.now();
    afterWait?.(now - waitStart);
    requestTimes.push(now);
    nextRequestAt = now + 4_100;
    return fetch(url, { ...init, redirect: 'error' });
  }

  const discovery = await pacedFetch(`${GEMINI_BASE_URL}/models`, {
    headers: { authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(12_000),
  });
  if (!discovery.ok) throw new EvalError(`Gemini model discovery returned HTTP ${discovery.status}.`);
  const listed = (await discovery.json()) as { data?: { id: string }[] };
  if (!Array.isArray(listed.data)) throw new EvalError('Gemini model discovery returned an unexpected shape.');
  const relevantIds = [...models, latest];
  const advertised = listed.data.map(({ id }) => id.replace(/^models\//, '')).filter((id) => relevantIds.includes(id));
  console.error(
    `Advertised Flash-Lite IDs: ${advertised.join(', ') || 'none'}. Evaluating ${photos.length} reviewed scene(s).`,
  );

  const results = new Map<string, Row[]>();
  const unavailable = new Set<string>();
  async function run(candidates: readonly string[]) {
    for (const model of candidates) results.set(model, []);
    for (const photo of photos) {
      for (const model of candidates) {
        if (unavailable.has(model)) continue;
        await waitForSlot();
        const start = performance.now();
        const firstRequest = requestTimes.length;
        const row: Row = {
          id: photo.id,
          expected: photo.expectedAssetIds,
          target: photo.expectedAssetIds.some((id) => catalog.get(id) === 'stock')
            ? 'company'
            : photo.expectedAssetIds.length > 0
              ? 'theme'
              : 'unmatched',
          returned: [],
          fallback: [],
          status: 0,
          latencyMs: 0,
          pacingMs: 0,
          requests: 0,
          meteredRequests: 0,
          input: 0,
          output: 0,
        };
        const response = await handleScan(
          new Request('https://local.invalid/scan', {
            method: 'POST',
            body: JSON.stringify({ imageBase64: photo.bytes.toString('base64'), mimeType: 'image/jpeg' }),
          }),
          { VISION_API_KEY: apiKey, VISION_BASE_URL: GEMINI_BASE_URL, VISION_MODEL: model },
          {
            analyze: async (image, env) => {
              try {
                const vision = await analyzePhoto(image, env, {
                  fetchImpl: (url, init) =>
                    pacedFetch(url, init, (ms) => {
                      row.pacingMs += ms;
                    }),
                  onUsage: ({ input, output }, reportedModel) => {
                    row.meteredRequests += 1;
                    row.input += input;
                    row.output += output;
                    if (reportedModel && /^gemini-[a-z0-9.-]+$/.test(reportedModel)) row.returnedModel = reportedModel;
                  },
                });
                if (thresholdMatchers.length) {
                  row.thresholdMatches = Object.fromEntries(
                    thresholdMatchers.map(({ threshold, matcher }) => [
                      threshold,
                      matcher.matchCompanies(vision.companies).map(({ entry }) => entry.id),
                    ]),
                  );
                }
                return vision;
              } catch (error) {
                if (error instanceof VisionError) {
                  row.failure = error.kind;
                  row.upstreamStatus = error.upstreamStatus;
                }
                throw error;
              }
            },
          },
        );
        row.latencyMs = Math.max(0, Math.round(performance.now() - start - row.pacingMs));
        row.pacingMs = Math.round(row.pacingMs);
        row.status = response.status;
        row.requests = requestTimes.length - firstRequest;
        if (response.ok) {
          const body = ScanResponse.parse(await response.json());
          row.returned = body.data.companies.map(({ assetId }) => assetId);
          row.fallback = body.data.fallback?.assetIds ?? [];
          if (examples.has(photo.id)) row.example = body;
        }
        if ([401, 403, 404, 429].includes(row.upstreamStatus ?? 0)) unavailable.add(model);
        results.get(model)?.push(row);
        console.error(
          `${model} ${photo.id}: HTTP ${row.status}${row.upstreamStatus ? ` (Gemini ${row.upstreamStatus})` : ''}, ${row.latencyMs}ms, ${row.returned.join(', ') || 'no companies'}`,
        );
      }
    }
  }

  await run(models);
  // A moving alias is useful only when neither pinned ID is accessible and discovery lists it.
  if (
    models.every((model) => unavailable.has(model) && results.get(model)?.[0]?.upstreamStatus === 404) &&
    advertised.includes(latest)
  ) {
    await run([latest]);
  }
  await print(
    {
      manifestSha256: dataset.manifestSha256,
      manifestEntries: dataset.entries,
      selectedScenes: photos.map(({ id, sha256 }) => ({ id, sha256 })),
      exclusions,
      advertised,
      requestCount: requestTimes.length,
      peakRequestsIn60s: Math.max(
        ...requestTimes.map((start, index) => requestTimes.slice(index).filter((time) => time - start < 60_000).length),
      ),
      results: Object.fromEntries(
        [...results].map(([model, rows]) => [model, { ...summarize(rows, catalog, model), rows }]),
      ),
    },
    values.output,
  );
}

async function print(value: unknown, output?: string) {
  const json = JSON.stringify(value, null, 2);
  if (output) await writeFile(output, `${json}\n`, 'utf8');
  else console.log(json);
}

class EvalError extends Error {}
void main().catch((error: unknown) => {
  console.error(
    error instanceof EvalError
      ? error.message
      : 'Eval failed while reading inputs, contacting Gemini, or writing results.',
  );
  process.exitCode = 1;
});
