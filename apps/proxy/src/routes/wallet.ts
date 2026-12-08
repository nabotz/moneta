/**
 * `GET /wallet/:address?currency=` — what the Jar screen shows.
 *
 * Only catalog mints are returned: this is the Moneta portfolio, not a full wallet viewer, and the
 * contract says "only catalog assets (stocks/ETFs/commodities)".
 *
 * Amounts: `/onchain/wallets/{a}/balances` gives both `balance_raw` (smallest units) and `balance`
 * (decimals applied). We use `balance` and never re-apply `decimals` ourselves.
 *
 *   TODO(T2/T6): verify with a real key whether `balance` on a Token-2022 xStock already includes
 *   the `scaledUiAmountConfig` multiplier (dividends), or is the raw decimals-applied amount. We
 *   cannot verify without a Coingecko key, and the samples only contain Backpack (spl-token)
 *   balances. If Coingecko does NOT apply the multiplier, the app must multiply the value by the
 *   mint's current scaled-UI multiplier read from Solana RPC before showing it. Until that is
 *   confirmed, treat `amount` as "UI amount as reported by Coingecko".
 *
 * `totalUsd` is the sum of the returned holdings (not Coingecko's whole-wallet total), so the number
 * on the screen always equals what the list below it adds up to.
 */
import { WalletResponse, type WalletSummary } from '@moneta/shared';
import type { z } from 'zod';

/** `WalletHolding` is exported as a schema only; derive the type from the contract. */
type WalletHolding = z.infer<typeof WalletResponse>['data']['holdings'][number];
import type { Context } from 'hono';
import type { ProxyServices } from '../deps';
import { catalogByMint } from '../catalog';
import { meta, sendContract } from '../http';
import { nowIso, round } from '../util';
import { parseAddress, parseCurrency } from './params';

export async function walletRoute(c: Context, services: ProxyServices): Promise<Response> {
  const address = parseAddress(c.req.param('address') ?? '');
  const currency = parseCurrency(c.req.query('currency'));

  const [balances, pnl] = await Promise.all([
    services.walletBalances(address),
    services.walletPnl(address).catch(() => []),
  ]);

  const byMint = catalogByMint();
  const pnlByAddress = new Map(pnl.map((row) => [row.address, row]));
  const rate = await services.currency.rateFor(currency);

  const holdings: WalletHolding[] = [];
  for (const balance of balances.balances) {
    const entry = byMint.get(balance.address);
    if (!entry) continue; // not a Moneta asset (USDC, SOL, random memecoins…)
    const cost = pnlByAddress.get(balance.address);
    const holding: WalletHolding = {
      assetId: entry.id,
      symbol: entry.symbol,
      mint: balance.address,
      amount: round(balance.balance),
      valueUsd: round(balance.valueUsd * rate),
    };
    if (cost?.averageBuyPriceUsd !== undefined) holding.avgBuyUsd = round(cost.averageBuyPriceUsd * rate);
    if (holding.avgBuyUsd !== undefined) {
      // Per-holding PnL from the cost basis, in the requested currency. Coingecko's own
      // `unrealized_pnl_usd` is wallet-wide and mixes tokens we filter out, so we do the arithmetic.
      holding.pnlUsd = round((balance.priceUsd ?? 0) * balance.balance * rate - holding.avgBuyUsd * balance.balance);
    }
    holdings.push(holding);
  }

  holdings.sort((a, b) => b.valueUsd - a.valueUsd);

  const data: WalletSummary = {
    address: balances.address || address,
    totalUsd: round(holdings.reduce((sum, holding) => sum + holding.valueUsd, 0)),
    holdings,
    updatedAt: balances.updatedAt ?? nowIso(),
  };

  return sendContract(c, WalletResponse, { data, meta: meta(services.stale.isStale) });
}