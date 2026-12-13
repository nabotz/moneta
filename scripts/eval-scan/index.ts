import { writeFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { ScanResponse, type CatalogEntry } from '@moneta/shared';
import { loadCatalog } from '../../apps/proxy/src/catalog';
import { aliasesJson, themesJson } from '../../apps/proxy/src/data.generated';
import { handleScan } from '../../apps/proxy/src/scan';
import { createMatcher } from '../../apps/proxy/src/scan/matcher';
import {
  GEMINI_BASE_URL,
  GEMINI_MODEL,
  GEMMA_HEDGE_DELAY_MS,
  WORKERS_AI_MODEL,
} from '../../apps/proxy/src/scan/vision';
import { SCAN_TIMEOUT_MS } from '../../apps/proxy/src/scan/deadline';
import { loadDataset } from './dataset';
import { openLiveBinding } from './live-binding';

type ResponseBody = ReturnType<typeof ScanResponse.parse>;
const models = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'] as const;
const latest = 'gemini-flash-lite-latest';
const frozenManifest = '53d611ec14b2081cb3511938da2d83776b304d639880339b8d61ca4cb8e35ba0';
const excludedScene = 'generic-cardboard-01';
const prices: Record<string, { input: number; output: number }> = {
  'gemini-3.5-flash-lite': { input: 0.3, output: 2.5 },
  'gemini-3.1-flash-lite': { input: 0.25, output: 1.5 },
  [WORKERS_AI_MODEL]: { input: 0.1, output: 0.3 },
};

interface Row {
  id: string;
  expected: string[];
  target: 'company' | 'theme' | 'unmatched';
  excludedFromScoring?: boolean;
  returned: string[];
  fallback: string[];
  status: number;
  failure?: string;
  upstreamStatus?: number;
  latencyMs: number;
  requests: number;
  forced503s?: number;
  workersAiRequests?: number;
  workersAiInput?: number;
  workersAiOutput?: number;
  failureProvider?: string;
  selectedProvider?: 'gemini' | 'workers_ai';
  meteredRequests: number;
  input: number;
  output: number;
  returnedModel?: string;
  example?: ResponseBody;
  thresholdMatches?: Record<string, string[]>;
}

function summarize(rows: Row[], catalog: ReadonlyMap<string, CatalogEntry['type']>, requestedModel: string) {
  const scored = rows.filter((row) => !row.excludedFromScoring);
  const positives = scored.filter(({ target }) => target === 'company');
  const negatives = scored.filter(({ target }) => target === 'unmatched');
  const themeTargets = scored.filter(({ target }) => target === 'theme');
  const successfulLatency = rows
    .filter(({ status }) => status === 200)
    .map(({ latencyMs }) => latencyMs)
    .sort((a, b) => a - b);
  const allLatency = rows.map(({ latencyMs }) => latencyMs).sort((a, b) => a - b);
  const percentile = (sorted: number[], p: number) => sorted[Math.ceil(sorted.length * p) - 1] ?? null;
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
    scored: scored.length,
    successful: successfulLatency.length,
    branded: positives.length,
    noCatalogCompany: negatives.length,
    themeTargets: themeTargets.length,
    precisionAt3: average(positives.map((row) => hitsAt3(row) / 3)),
    precisionAt3Ceiling: average(positives.map((row) => Math.min(3, new Set(row.expected).size) / 3)),
    precisionAmongReturnedAt3: average(positives.map((row) => hitsAt3(row) / (Math.min(3, row.returned.length) || 1))),
    correctCompanyRate: average(positives.map((row) => Number(row.returned.some((id) => row.expected.includes(id))))),
    correctCompanyRateAll: average(
      scored.map((row) => Number(row.target === 'company' && row.returned.some((id) => row.expected.includes(id)))),
    ),
    noCompanyFallbackRate: average(
      negatives.map((row) => Number(row.returned.length === 0 && row.fallback.length > 0)),
    ),
    expectedThemeFallbackRate: average(
      themeTargets.map((row) => Number(row.fallback.some((id) => row.expected.includes(id)))),
    ),
    nonCatalogIds: rows.flatMap((row) => [...row.returned, ...row.fallback]).filter((id) => !catalog.has(id)).length,
    p50Ms: percentile(successfulLatency, 0.5),
    p95Ms: percentile(successfulLatency, 0.95),
    allP50Ms: percentile(allLatency, 0.5),
    allP95Ms: percentile(allLatency, 0.95),
    maxMs: allLatency.at(-1) ?? null,
    requests: rows.reduce((total, row) => total + row.requests, 0),
    workersAiRequests: rows.reduce((total, row) => total + (row.workersAiRequests ?? 0), 0),
    workersAiWins: rows.filter((row) => row.status === 200 && row.selectedProvider === 'workers_ai').length,
    workersAiMetered: rows.filter(({ workersAiInput }) => workersAiInput !== undefined).length,
    workersAiInput: rows.reduce((total, row) => total + (row.workersAiInput ?? 0), 0),
    workersAiOutput: rows.reduce((total, row) => total + (row.workersAiOutput ?? 0), 0),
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
      'live-reliability': { type: 'boolean' },
      'forced-only': { type: 'boolean' },
      'whole-path-only': { type: 'boolean' },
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
  if (values['forced-only'] && values['whole-path-only']) throw new EvalError('Select only one live pass.');
  const live = values['live-reliability'] || values['forced-only'] || values['whole-path-only'];
  if (live && (dataset.manifestSha256 !== frozenManifest || dataset.photos.length !== 30 || values.exclude)) {
    throw new EvalError(
      'Reliability evaluation requires all 30 frozen, reviewed files and its built-in label exclusion.',
    );
  }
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
    if (live && photo.id === excludedScene) {
      exclusions.push({ id: photo.id, reason: 'excluded from match scoring in scene review' });
      return true;
    }
    if (excluded.has(photo.id)) {
      exclusions.push({ id: photo.id, reason: 'excluded in scene review' });
      return false;
    }
    const missingIds = photo.expectedAssetIds.filter((id) => !catalog.has(id));
    if (missingIds.length)
      exclusions.push({ id: photo.id, reason: `expected ids absent from catalog: ${missingIds.join(', ')}` });
    return missingIds.length === 0;
  });
  if (!photos.length || (live && !selected && photos.length !== 30))
    throw new EvalError(
      'No reviewed photos with catalog-valid labels. Generate the proxy data first with the existing embed script.',
    );
  const apiKey = values['forced-only'] ? 'forced-503-eval' : process.env.VISION_API_KEY;
  if (!apiKey?.trim()) throw new EvalError('VISION_API_KEY is missing in this Node process.');

  const requestTimes: number[] = [];
  async function waitForScanSlot() {
    // Reserve two slots in the rolling window before the scan starts. The retry uses
    // the same caps as production, so quota pacing cannot turn it into a local timeout.
    const oldest = requestTimes.at(-14);
    const remaining = oldest === undefined ? 0 : oldest + 60_100 - performance.now();
    if (remaining > 0) await delay(Math.ceil(remaining));
  }
  const recordedFetch: typeof fetch = async (url, init) => {
    if (url !== `${GEMINI_BASE_URL}/models` && url !== `${GEMINI_BASE_URL}/chat/completions`)
      throw new EvalError('Unexpected Gemini endpoint.');
    init?.signal?.throwIfAborted();
    requestTimes.push(performance.now());
    return fetch(url, { ...init, redirect: 'manual' });
  };

  let advertised: string[] = [];
  if (!live) {
    const discovery = await recordedFetch(`${GEMINI_BASE_URL}/models`, {
      headers: { authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(12_000),
    });
    if (!discovery.ok) throw new EvalError(`Gemini model discovery returned HTTP ${discovery.status}.`);
    const listed = (await discovery.json()) as { data?: { id: string }[] };
    if (!Array.isArray(listed.data)) throw new EvalError('Gemini model discovery returned an unexpected shape.');
    const relevantIds = [...models, latest];
    advertised = listed.data.map(({ id }) => id.replace(/^models\//, '')).filter((id) => relevantIds.includes(id));
  }
  console.error(`Evaluating ${photos.length} reviewed scene(s).`);
  const binding = live ? await openLiveBinding() : undefined;

  const results = new Map<string, Row[]>();
  const unavailable = new Set<string>();
  async function run(candidates: readonly string[], force = false) {
    const keyFor = (model: string) => (force ? 'forced-fallback' : live ? 'whole-path' : model);
    for (const model of candidates) results.set(keyFor(model), []);
    for (const photo of photos) {
      for (const model of candidates) {
        if (!live && unavailable.has(model)) continue;
        if (!force) await waitForScanSlot();
        const start = performance.now();
        const firstRequest = requestTimes.length;
        const row: Row = {
          id: photo.id,
          ...(live && photo.id === excludedScene ? { excludedFromScoring: true } : {}),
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
          {
            VISION_API_KEY: force ? 'forced-503-eval' : apiKey,
            VISION_BASE_URL: GEMINI_BASE_URL,
            VISION_MODEL: model,
            AI: binding && {
              run: (name, input) => {
                row.workersAiRequests = (row.workersAiRequests ?? 0) + 1;
                return binding.ai.run(name, input);
              },
            },
          },
          {
            vision: {
              fetchImpl: force
                ? async () => {
                    row.forced503s = (row.forced503s ?? 0) + 1;
                    return new Response(null, { status: 503 });
                  }
                : recordedFetch,
              onUsage: ({ input, output }, provider, reportedModel) => {
                if (provider === 'workers_ai') {
                  row.workersAiInput = input;
                  row.workersAiOutput = output;
                  return;
                }
                row.meteredRequests += 1;
                row.input += input;
                row.output += output;
                if (reportedModel && /^gemini-[a-z0-9.-]+$/.test(reportedModel)) row.returnedModel = reportedModel;
              },
              onSelected: (vision, provider) => {
                row.selectedProvider = provider;
                if (thresholdMatchers.length) {
                  row.thresholdMatches = Object.fromEntries(
                    thresholdMatchers.map(({ threshold, matcher }) => [
                      threshold,
                      matcher.matchCompanies(vision.companies).map(({ entry }) => entry.id),
                    ]),
                  );
                }
              },
              onFailure: (error) => {
                row.failure = error.kind;
                row.failureProvider = error.provider;
                row.upstreamStatus = error.upstreamStatus;
              },
            },
          },
        );
        row.latencyMs = Math.round(performance.now() - start);
        row.status = response.status;
        row.requests = requestTimes.length - firstRequest;
        if (response.ok) {
          const body = ScanResponse.parse(await response.json());
          row.returned = body.data.companies.map(({ assetId }) => assetId);
          row.fallback = body.data.fallback?.assetIds ?? [];
          if (examples.has(photo.id)) row.example = body;
        }
        if ([401, 403, 404, 429].includes(row.upstreamStatus ?? 0)) unavailable.add(model);
        results.get(keyFor(model))?.push(row);
        console.error(
          `${keyFor(model)} ${photo.id}: HTTP ${row.status}${row.failure ? ` (${row.failureProvider}: ${row.failure}${row.upstreamStatus ? ` ${row.upstreamStatus}` : ''})` : ''}, ${row.latencyMs}ms, ${row.returned.join(', ') || 'no companies'}`,
        );
      }
    }
  }

  try {
    if (live) {
      // Score the fallback even if a Gemini incident or quota slows the whole-path pass.
      if (!values['whole-path-only']) await run([GEMINI_MODEL], true);
      if (!values['forced-only']) await run([GEMINI_MODEL]);
    } else {
      await run(models);
      if (
        models.every((model) => unavailable.has(model) && results.get(model)?.[0]?.upstreamStatus === 404) &&
        advertised.includes(latest)
      )
        await run([latest]);
    }
  } finally {
    await binding?.dispose();
  }
  await print(
    {
      manifestSha256: dataset.manifestSha256,
      manifestEntries: dataset.entries,
      selectedScenes: photos.map(({ id, sha256 }) => ({ id, sha256 })),
      exclusions,
      advertised,
      requestCount: requestTimes.length,
      ...(live
        ? {
            primary: GEMINI_MODEL,
            workersAi: WORKERS_AI_MODEL,
            hedgeDelayMs: GEMMA_HEDGE_DELAY_MS,
            scanTimeoutMs: SCAN_TIMEOUT_MS,
          }
        : {}),
      peakRequestsIn60s: Math.max(
        0,
        ...requestTimes.map((start, index) => requestTimes.slice(index).filter((time) => time - start < 60_000).length),
      ),
      results: Object.fromEntries(
        [...results].map(([model, rows]) => [
          model,
          { ...summarize(rows, catalog, model === 'whole-path' ? GEMINI_MODEL : model), rows },
        ]),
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
