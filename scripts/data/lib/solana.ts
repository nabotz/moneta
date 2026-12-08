/**
 * Solana mint facts from a public RPC (no key): owning token program and
 * decimals.
 *
 * `getMultipleAccounts` with `jsonParsed` returns the mint account parsed, so
 * one call answers both questions:
 *   owner  → token program (token-2022 vs spl-token), what a wallet needs to
 *            build a transfer instruction
 *   parsed.info.decimals → decimals (issuers differ: xStocks 8, Backpack 6)
 */
import { chunk } from './http';
import { PATHS, log, readJsonIfExists, writeJson } from './io';

/** Token-2022 program id (base58, mainnet). */
export const TOKEN_PROGRAM_2022 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
/** SPL Token program id (base58, mainnet). */
export const TOKEN_PROGRAM_SPL = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';

export type TokenProgram = 'token-2022' | 'spl-token';
export type MintInfo = { program: TokenProgram; decimals?: number };
export type MintInfoMap = Record<string, MintInfo>;

const DEFAULT_RPC = 'https://api.mainnet-beta.solana.com';

function classify(owner: string | null | undefined): TokenProgram | null {
  if (owner === TOKEN_PROGRAM_2022) return 'token-2022';
  if (owner === TOKEN_PROGRAM_SPL) return 'spl-token';
  return null;
}

type RpcAccount = {
  owner?: string;
  data?: { parsed?: { type?: string; info?: { decimals?: number } } } | [string, string];
} | null;
type RpcResponse = { result?: { value?: RpcAccount[] } };

async function rpcBatch(mints: string[], rpcUrl: string, retries = 3): Promise<MintInfoMap> {
  const out: MintInfoMap = {};
  for (let attempt = 0; attempt <= retries; attempt++) {
    let values: RpcAccount[];
    try {
      const res = await fetch(rpcUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        redirect: 'error',
        signal: AbortSignal.timeout(30_000),
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getMultipleAccounts',
          params: [mints, { encoding: 'jsonParsed' }],
        }),
      });
      if (!res.ok) throw new Error(`Solana RPC HTTP ${res.status}`);
      const body = (await res.json()) as RpcResponse;
      if (!Array.isArray(body.result?.value) || body.result.value.length !== mints.length) {
        throw new Error('Invalid Solana RPC account response');
      }
      values = body.result.value;
    } catch {
      if (attempt === retries) {
        throw new Error(`Solana RPC failed to return account data for ${mints.length} mints`);
      }
      await new Promise((r) => setTimeout(r, 1_000 * 2 ** attempt));
      continue;
    }

    mints.forEach((mint, index) => {
      const account = values[index];
      const program = classify(account?.owner);
      if (!program) return;
      const data = account?.data;
      if (!data || Array.isArray(data) || data.parsed?.type !== 'mint') return;
      const decimals = data.parsed.info?.decimals;
      out[mint] = typeof decimals === 'number' ? { program, decimals } : { program };
    });
    return out;
  }
  return out;
}

/**
 * Resolve token program + decimals for every mint. Cached in
 * `data/raw/solana_token_programs.json` so repeat runs only ask the RPC about
 * new mints.
 */
export async function resolveMintInfo(
  mints: string[],
  options: { offline?: boolean; rpcUrl?: string } = {},
): Promise<{ info: MintInfoMap; fetched: number; fromCache: number; missing: string[] }> {
  const cache = (await readJsonIfExists<MintInfoMap>(PATHS.solanaPrograms)) ?? {};
  const unique = [...new Set(mints)].filter(Boolean);
  const unknown = unique.filter((mint) => !cache[mint]);
  const fromCache = unique.length - unknown.length;

  if (options.offline) {
    const missing = unknown;
    if (missing.length) {
      log.warn(
        `${missing.length} mint(s) have no cached mint info — run without --offline once to fill data/raw/solana_token_programs.json`,
      );
    }
    return { info: cache, fetched: 0, fromCache, missing };
  }

  const rpcUrl = options.rpcUrl ?? process.env.SOLANA_RPC_URL ?? DEFAULT_RPC;
  let fetched = 0;
  for (const batch of chunk(unknown, 100)) {
    const resolved = await rpcBatch(batch, rpcUrl);
    for (const [mint, mintInfo] of Object.entries(resolved)) {
      cache[mint] = mintInfo;
      fetched += 1;
    }
  }

  if (fetched > 0) {
    const sorted: MintInfoMap = {};
    for (const mint of Object.keys(cache).sort()) sorted[mint] = cache[mint];
    await writeJson(PATHS.solanaPrograms, sorted);
  }

  const missing = unique.filter((mint) => !cache[mint]);
  if (missing.length) {
    log.warn(`${missing.length} address(es) did not resolve to a recognized mainnet mint: ${missing.slice(0, 5).join(', ')}`);
  }
  return { info: cache, fetched, fromCache, missing };
}
