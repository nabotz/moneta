import { z } from 'zod';
import { UpstreamError } from './errors';

const DEFAULT_MAINNET_RPC_URL = 'https://solana-rpc.publicnode.com';
const multiplier = z.union([z.number(), z.string()]).transform(Number).pipe(z.number().positive());
const scaledUiConfig = z.object({
  multiplier,
  newMultiplier: multiplier,
  newMultiplierEffectiveTimestamp: z.number().int(),
});
const mintResponse = z.object({
  result: z.object({
    value: z.object({
      data: z.object({
        parsed: z.object({
          type: z.literal('mint'),
          info: z.object({
            extensions: z.array(z.object({ extension: z.string(), state: z.unknown() })).optional(),
          }),
        }),
      }),
    }),
  }),
});

export type ScaledUiConfig = z.infer<typeof scaledUiConfig> | null;

export async function loadScaledUiConfig(
  mint: string,
  fetchImpl: typeof fetch,
  rpcUrl = DEFAULT_MAINNET_RPC_URL,
): Promise<ScaledUiConfig> {
  try {
    const response = await fetchImpl(rpcUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'getAccountInfo',
        params: [mint, { encoding: 'jsonParsed', commitment: 'confirmed' }],
      }),
      signal: AbortSignal.timeout(5_000),
    });
    if (response.ok) {
      const mintInfo = mintResponse.parse(await response.json()).result.value.data.parsed.info;
      const extension = mintInfo.extensions?.find(({ extension }) => extension === 'scaledUiAmountConfig');
      return extension ? scaledUiConfig.parse(extension.state) : null;
    }
  } catch {
    // The RPC URL can carry a credential. Do not propagate fetch or parsing details.
  }
  throw new UpstreamError('Solana RPC could not return mint metadata');
}

export function activeMultiplier(config: ScaledUiConfig, nowMs: number): number {
  if (!config) return 1;
  return nowMs / 1_000 >= config.newMultiplierEffectiveTimestamp ? config.newMultiplier : config.multiplier;
}
