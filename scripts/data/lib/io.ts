/** Paths + JSON I/O + logging for the data builders (repo-root relative, cwd-independent). */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Repo root — scripts/data/lib/io.ts is three levels down. */
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

export const PATHS = {
  root: ROOT,
  samples: join(ROOT, 'docs', 'samples'),
  data: join(ROOT, 'data'),
  raw: join(ROOT, 'data', 'raw'),
  evidence: join(ROOT, 'docs', 'evidence', 'T4'),
  catalog: join(ROOT, 'data', 'catalog.json'),
  aliases: join(ROOT, 'data', 'aliases.json'),
  themes: join(ROOT, 'data', 'themes.json'),
  etfProfiles: join(ROOT, 'data', 'etf_profiles.json'),
  evalPhotosJson: join(ROOT, 'data', 'eval', 'photos.json'),
  evalPhotosDir: join(ROOT, 'data', 'eval', 'photos'),
  assetIndex: join(ROOT, 'data', 'raw', 'rwas_asset_index.json'),
  solanaPrograms: join(ROOT, 'data', 'raw', 'solana_token_programs.json'),
  onchainCache: join(ROOT, 'data', 'raw', 'onchain_tokens_multi'),
  avCache: join(ROOT, 'data', 'raw', 'alphavantage'),
};

/** Resolve `path` against the repo root unless it is already absolute. */
export function repoPath(path: string): string {
  return isAbsolute(path) ? path : join(ROOT, path);
}

export async function readJson<T>(path: string): Promise<T> {
  const text = await readFile(repoPath(path), 'utf8');
  return JSON.parse(text) as T;
}

export async function readJsonIfExists<T>(path: string): Promise<T | null> {
  try {
    return await readJson<T>(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

export async function writeJson(path: string, value: unknown): Promise<void> {
  const target = repoPath(path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, `${JSON.stringify(value, null, 1)}\n`, 'utf8');
}

/** Stable key ordering for `Record<string, …>` outputs. */
export function sortRecord<T>(record: Record<string, T>): Record<string, T> {
  const out: Record<string, T> = {};
  for (const key of Object.keys(record).sort()) out[key] = record[key];
  return out;
}

export const log = {
  step: (message: string) => console.log(`• ${message}`),
  info: (message: string) => console.log(`  ${message}`),
  warn: (message: string) => console.warn(`! ${message}`),
  ok: (message: string) => console.log(`✓ ${message}`),
  fail: (message: string) => console.error(`✗ ${message}`),
};

/** `--name=value` argument lookup; returns undefined when absent. */
export function arg(name: string): string | undefined {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit?.slice(name.length + 3);
}

export function flag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

export function intArg(name: string, fallback?: number): number | undefined {
  const raw = arg(name);
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`--${name} must be a number, got "${raw}"`);
  return value;
}

/** Exit with a clear message instead of a stack trace for expected failures. */
export function fatal(message: string): never {
  log.fail(message);
  process.exit(1);
}

/** Count entries per key, for evidence summaries. */
export function countBy<T>(items: T[], key: (item: T) => string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const item of items) {
    const k = key(item);
    out[k] = (out[k] ?? 0) + 1;
  }
  return out;
}

/** First N items, for the "3 sample rows" evidence lines. */
export function sampleRows<T>(items: T[], n = 3): T[] {
  return items.slice(0, n);
}