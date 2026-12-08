/**
 * Risk flags shown on the asset screen.
 *
 * Tokenized stocks are permissioned assets: issuers usually keep a freeze authority and mint
 * authority so they can comply with regulators. The app must say that in plain English — it is the
 * difference between "this is a stock" and "an issuer can freeze the token in your wallet".
 *
 * Source: Coingecko `/onchain/networks/solana/tokens/{mint}/info` (`freeze_authority`,
 * `mint_authority`), cached 24 h.
 */
import type { CatalogEntry } from '@moneta/shared';
import type { z } from 'zod';
import type { RiskFlags as RiskFlagsSchema } from '@moneta/shared';

/** The contract exports `RiskFlags` as a schema only; derive the type rather than duplicate it. */
type RiskFlags = z.infer<typeof RiskFlagsSchema>;
import { TTL, cacheKey, swr, type CacheStore, type StaleTracker } from './cache';
import type { CoingeckoClient } from './coingecko';

const FREEZABLE_NOTE =
  'The issuer can freeze transfers of this token, as regulated tokenized stocks usually allow.';
const PAUSABLE_NOTE = 'The issuer can change the token supply, so the number of tokens you hold is not fixed.';
const CONTROLLED_NOTE = 'The issuer can freeze transfers and change the token supply, as regulated tokenized stocks usually allow.';
const OPEN_NOTE = 'No freeze or supply authority was found on this token when we last checked.';

export class RiskService {
  constructor(
    private readonly client: CoingeckoClient,
    private readonly cache: CacheStore,
    private readonly tracker?: StaleTracker,
  ) {}

  /**
   * Risk flags for a catalog entry. Non-tradable assets (no Solana mint) and tokens whose metadata
   * we cannot read get the conservative "issuer can control it" text: telling a user "no risks" on
   * a guess would be worse than repeating the usual warning.
   */
  async riskFor(entry: CatalogEntry): Promise<RiskFlags> {
    const mint = entry.solana?.mint;
    if (!mint) {
      return {
        freezable: false,
        pausable: false,
        note: 'This asset is not tradable on Solana yet, so there is no token to inspect.',
      };
    }

    const info = await this.tokenInfo(mint);
    if (!info) {
      return { freezable: true, pausable: true, note: CONTROLLED_NOTE };
    }

    const freezable = info.freezeAuthority;
    // TODO(T2/T6): `pausable` should come from the Token-2022 "pausable" extension. Coingecko's
    // token info does not expose it; `mint_authority` is the closest issuer control it does expose,
    // so we treat "issuer can mint" as "issuer can change what you hold". Revisit if we can read the
    // mint account extensions from Solana RPC directly.
    const pausable = info.mintAuthority;
    return {
      freezable,
      pausable,
      note: freezable && pausable ? CONTROLLED_NOTE : freezable ? FREEZABLE_NOTE : pausable ? PAUSABLE_NOTE : OPEN_NOTE,
    };
  }

  private async tokenInfo(mint: string) {
    const result = await swr(
      this.cache,
      cacheKey('token-info', mint),
      TTL.tokenInfo,
      () => this.client.tokenInfo(mint),
      this.tracker,
    );
    return result.value;
  }

  /** Holder count over time (6 h cache); the last point is "holders onchain today". */
  async holderCount(entry: CatalogEntry): Promise<number | undefined> {
    const mint = entry.solana?.mint;
    if (!mint) return undefined;
    try {
      const result = await swr(
        this.cache,
        cacheKey('holders', mint),
        TTL.holders,
        () => this.client.holdersChart(mint),
        this.tracker,
      );
      const last = result.value.at(-1);
      if (last?.count !== undefined) return Math.round(last.count);
    } catch {
      // Fall through to the token-info snapshot below.
    }
    const info = await this.tokenInfo(mint);
    return info?.holdersCount;
  }
}