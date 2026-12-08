#!/usr/bin/env tsx
/**
 * Download the scan-eval photo set declared in `data/eval/photos.json` into
 * `data/eval/photos/` (JPEG, ≤ 1024 px long side), and write the resolved
 * manifest back with the real file URL, author and license.
 *
 * Sources are openly licensed: Wikimedia Commons (CC BY / CC BY-SA / CC0 /
 * public domain). Each entry in `photos.json` carries a `searchQuery`; this
 * script asks the Commons API for the best match, prefers files whose license is
 * redistributable, and records the license + author so T3 can cite them.
 *
 *   npx tsx scripts/data/fetch-eval-photos.ts                 # all 30 (network)
 *   npx tsx scripts/data/fetch-eval-photos.ts --limit=5       # smoke test
 *   npx tsx scripts/data/fetch-eval-photos.ts --check         # OFFLINE: validate
 *                                                             # photos.json only
 *
 * `--check` makes no network calls and no writes: it validates the manifest
 * (shape, unique ids, ids that exist in the catalog/universe, license field,
 * how many no-brand scenes there are) so the eval set can be reviewed before
 * anyone downloads. The default mode resolves and downloads the images.
 *
 * Commons throttles anonymous clients, so searches are spaced out and retried
 * with backoff on HTTP 429.
 *
 * License policy: only CC0 / public domain / CC BY / CC BY-SA are accepted
 * (`ALLOWED_LICENSES`). Anything else is skipped and reported, never silently
 * downloaded.
 */
import { spawn } from 'node:child_process';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arg, flag, intArg, log, PATHS, readJson, writeJson } from './lib/io';

type PhotoEntry = {
  id: string;
  description: string;
  expectedAssetIds: string[];
  license: string;
  sourceUrl: string;
  searchQuery: string;
  category: string;
  /** Filled in by this script once a real file has been resolved. */
  fileUrl?: string;
  author?: string;
  resolvedLicense?: string;
  localFile?: string;
  width?: number;
  height?: number;
  status?: 'downloaded' | 'cached' | 'unresolved';
};

const ALLOWED_LICENSES = ['cc0', 'public domain', 'cc by', 'cc by-sa'];

const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';
const USER_AGENT = 'MonetaScanEval/1.0 (Long Tail hackathon eval set; contact: repo owner)';
/** Commons answers 429 quickly for anonymous bursts; keep one search per 1.5 s. */
const SEARCH_INTERVAL_MS = 1_500;

type CommonsPage = {
  title: string;
  imageinfo?: Array<{
    url: string;
    thumburl?: string;
    thumbwidth?: number;
    thumbheight?: number;
    width?: number;
    height?: number;
    mime?: string;
    extmetadata?: Record<string, { value?: string }>;
  }>;
};

/** Strip HTML that Commons puts in extmetadata values. */
function plain(value: string | undefined): string {
  if (!value) return '';
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function licenseOf(page: CommonsPage): string {
  const meta = page.imageinfo?.[0]?.extmetadata ?? {};
  const short = plain(meta['LicenseShortName']?.value) || plain(meta['License']?.value);
  return short;
}

function isAllowed(license: string): boolean {
  const value = license.toLowerCase();
  return ALLOWED_LICENSES.some((allowed) => value.includes(allowed));
}

async function commonsSearch(query: string, limit = 8, retries = 4): Promise<CommonsPage[]> {
  const url = new URL(COMMONS_API);
  url.search = new URLSearchParams({
    action: 'query',
    format: 'json',
    generator: 'search',
    gsrsearch: `filetype:bitmap ${query}`,
    gsrnamespace: '6',
    gsrlimit: String(limit),
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '1024',
  }).toString();

  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url, { headers: { 'user-agent': USER_AGENT, accept: 'application/json' } });
    if (res.status === 429 || res.status >= 500) {
      if (attempt === retries) throw new Error(`Commons search HTTP ${res.status}`);
      const retryAfter = Number(res.headers.get('retry-after'));
      const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1_000 : 3_000 * 2 ** attempt;
      log.info(`Commons throttled (${res.status}) — waiting ${Math.round(wait / 1_000)}s`);
      await new Promise((resolve) => setTimeout(resolve, wait));
      continue;
    }
    if (!res.ok) throw new Error(`Commons search HTTP ${res.status}`);
    const body = (await res.json()) as { query?: { pages?: Record<string, CommonsPage> } };
    const pages = Object.values(body.query?.pages ?? {});
    // Prefer larger, JPEG/WEBP images; Commons' "index" ordering is search rank.
    return pages.sort((a, b) => (b.imageinfo?.[0]?.width ?? 0) - (a.imageinfo?.[0]?.width ?? 0));
  }
  return [];
}

async function hasMagick(): Promise<boolean> {
  for (const bin of ['magick', 'convert']) {
    const ok = await new Promise<boolean>((resolve) => {
      const child = spawn(bin, ['-version'], { stdio: 'ignore' });
      child.on('error', () => resolve(false));
      child.on('close', (code) => resolve(code === 0));
    });
    if (ok) return true;
  }
  return false;
}

async function resizeWithMagick(input: string, output: string): Promise<void> {
  const bin = await hasMagick();
  if (!bin) throw new Error('ImageMagick not installed');
  await new Promise<void>((resolve, reject) => {
    const child = spawn('magick', [input, '-resize', '1024x1024>', '-quality', '88', output], {
      stdio: 'ignore',
    });
    child.on('error', () => reject(new Error('ImageMagick failed')));
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ImageMagick exit ${code}`))));
  });
}

async function download(url: string, target: string): Promise<number> {
  const res = await fetch(url, { headers: { 'user-agent': USER_AGENT } });
  if (!res.ok) throw new Error(`download HTTP ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  await writeFile(target, buffer);
  return buffer.length;
}

/** Offline review of the eval manifest: no network, no writes. */
async function checkManifest(entries: PhotoEntry[]): Promise<void> {
  const catalog = await readJson<Array<{ id: string }>>(PATHS.catalog).catch(() => []);
  const universe = await readJson<Array<{ id: string }>>(join(PATHS.samples, 'rwas_universe.json')).catch(() => []);
  const knownIds = new Set([...catalog.map((entry) => entry.id), ...universe.map((entry) => entry.id)]);
  const seen = new Set<string>();
  let failures = 0;

  for (const entry of entries) {
    if (!entry.id || seen.has(entry.id)) {
      log.fail(`duplicate or empty photo id: "${entry.id}"`);
      failures += 1;
    }
    seen.add(entry.id);
    if (!entry.description || !entry.searchQuery) {
      log.fail(`${entry.id}: missing description or searchQuery`);
      failures += 1;
    }
    if (!entry.license || entry.license.trim() === '') {
      log.fail(`${entry.id}: missing license`);
      failures += 1;
    }
    if (!entry.sourceUrl?.startsWith('https://')) {
      log.fail(`${entry.id}: sourceUrl must be https`);
      failures += 1;
    }
    for (const assetId of entry.expectedAssetIds) {
      if (knownIds.size > 0 && !knownIds.has(assetId)) {
        log.fail(`${entry.id}: expectedAssetIds has unknown id "${assetId}"`);
        failures += 1;
      }
    }
  }

  const noBrand = entries.filter((entry) => entry.expectedAssetIds.length === 0).length;
  const categories = new Set(entries.map((entry) => entry.category));
  if (entries.length < 30) {
    log.fail(`only ${entries.length} scenes, spec asks for 30`);
    failures += 1;
  }
  if (noBrand < 3) {
    log.fail(`only ${noBrand} no-brand scenes; the fallback path needs a few`);
    failures += 1;
  }

  if (failures === 0) {
    log.ok(`${entries.length} scenes · ${categories.size} categories · ${noBrand} no-brand · all ids valid`);
  } else {
    log.fail(`${failures} problem(s) in data/eval/photos.json`);
    process.exitCode = 1;
  }
  for (const entry of entries.slice(0, 3)) {
    log.info(`sample: ${entry.id} → [${entry.expectedAssetIds.join(', ') || 'fallback'}] ${entry.description}`);
  }
}

async function main(): Promise<void> {
  const checkOnly = flag('check');
  const limit = intArg('limit');
  const photos = await readJson<PhotoEntry[]>(PATHS.evalPhotosJson);
  const entries = limit ? photos.slice(0, limit) : photos;

  if (checkOnly) {
    log.step('fetch-eval-photos --check (offline manifest validation)');
    await checkManifest(entries);
    return;
  }

  log.step('fetch-eval-photos (downloading from Wikimedia Commons)');
  await mkdir(PATHS.evalPhotosDir, { recursive: true });
  const magick = await hasMagick();
  if (!magick) {
    log.warn('ImageMagick not found — using Commons 1024 px thumbnails as-is (already ≤ 1024 px wide)');
  }

  let downloaded = 0;
  let cached = 0;
  let unresolved = 0;

  for (const [index, entry] of entries.entries()) {
    const target = join(PATHS.evalPhotosDir, `${entry.id}.jpg`);
    try {
      const info = await stat(target);
      if (info.size > 0) {
        entry.localFile = `data/eval/photos/${entry.id}.jpg`;
        entry.status = 'cached';
        cached += 1;
        log.info(`${entry.id}: already downloaded (${Math.round(info.size / 1024)} kB)`);
        continue;
      }
    } catch {
      /* not downloaded yet */
    }

    if (index > 0) await new Promise((resolve) => setTimeout(resolve, SEARCH_INTERVAL_MS));

    let candidates: CommonsPage[];
    try {
      candidates = await commonsSearch(entry.searchQuery);
    } catch (error) {
      log.warn(`${entry.id}: search failed — ${(error as Error).message}`);
      entry.status = 'unresolved';
      unresolved += 1;
      continue;
    }

    const match = candidates.find((page) => {
      const info = page.imageinfo?.[0];
      if (!info) return false;
      const mime = info.mime ?? '';
      if (!mime.includes('jpeg') && !mime.includes('png') && !mime.includes('webp')) return false;
      return isAllowed(licenseOf(page));
    });

    if (!match) {
      log.warn(`${entry.id}: no openly licensed Commons match for "${entry.searchQuery}"`);
      entry.status = 'unresolved';
      unresolved += 1;
      continue;
    }

    const info = match.imageinfo![0];
    entry.fileUrl = info.url;
    entry.author = plain(info.extmetadata?.Artist?.value) || 'Unknown';
    entry.resolvedLicense = licenseOf(match);
    entry.width = info.thumbwidth ?? info.width;
    entry.height = info.thumbheight ?? info.height;

    try {
      const source = magick ? info.url : (info.thumburl ?? info.url);
      const temp = join(PATHS.evalPhotosDir, `${entry.id}.source`);
      await download(source, temp);
      if (magick) {
        await resizeWithMagick(temp, target);
        const { unlink } = await import('node:fs/promises');
        await unlink(temp).catch(() => undefined);
      } else {
        const { rename } = await import('node:fs/promises');
        await rename(temp, target);
      }
      entry.localFile = `data/eval/photos/${entry.id}.jpg`;
      entry.status = 'downloaded';
      downloaded += 1;
      log.ok(`${entry.id}: ${match.title} (${entry.resolvedLicense})`);
    } catch (error) {
      log.warn(`${entry.id}: ${(error as Error).message}`);
      entry.status = 'unresolved';
      unresolved += 1;
    }
  }

  await writeJson(PATHS.evalPhotosJson, photos);
  log.ok(`photos: ${downloaded} downloaded · ${cached} already present · ${unresolved} unresolved (of ${entries.length})`);
  log.info('unresolved entries keep their search URL so a human can pick a file by hand');
}

main().catch((error) => {
  log.fail((error as Error).message);
  process.exitCode = 1;
});
void arg;