/**
 * `GET /wallet/:address?currency=` — what the Jar screen shows.
 *
 * Only catalog mints are returned: this is the Moneta portfolio, not a full wallet viewer, and the
 * contract says "only catalog assets (stocks/ETFs/commodities)".
 *
 * The live NVDAx comparison in docs/evidence/T2/review.md confirmed that CoinGecko's `balance`
 * applies mint decimals. Apply the mint's active Token-2022 multiplier for display.
 *
 * `totalUsd` is the sum of the returned holdings (not Coingecko's whole-wallet total), so the number
 * on the screen always equals what the list below it adds up to.
 */
import { WalletResponse, type WalletSummary } from '@moneta/shared';
import type { Context } from 'hono';
import type { ProxyServices } from '../deps';
import { catalogByMint } from '../catalog';
import { meta, sendContract } from '../http';
import { nowIso, round } from '../util';
import { parseAddress, parseCurrency } from './params';

export async function walletRoute(c: Context, services: ProxyServices): Promise<Response> {
  const address = parseAddress(c.req.param('address') ?? '');
  parseCurrency(c.req.query('currency'));

  const [balances, pnl] = await Promise.all([
    services.walletBalances(address),
    services.walletPnl(address).catch(() => []),
  ]);

  const byMint = catalogByMint();
  const pnlByAddress = new Map(pnl.map((row) => [row.address, row]));
  const held = balances.balances.flatMap((balance) => {
    const entry = byMint.get(balance.address);
    return entry?.solana ? [{ balance, entry, listing: entry.solana }] : [];
  });
  const holdings = await Promise.all(held.map(async ({ balance, entry, listing }) => {
    const multiplier = listing.tokenProgram === 'token-2022' ? await services.walletMultiplier(listing.mint) : 1;
    const units = 10 ** listing.decimals;
    const rawAmount = balance.balanceRaw ?? Math.round(balance.balance * units);
    const cost = pnlByAddress.get(balance.address);
    const holding: WalletSummary['holdings'][number] = {
      assetId: entry.id,
      symbol: entry.symbol,
      mint: balance.address,
      amount: multiplier === 1 ? balance.balance : Math.trunc(rawAmount * multiplier) / units,
      valueUsd: round(balance.valueUsd),
    };
    if (cost?.averageBuyPriceUsd !== undefined) {
      // Express cost per displayed token. Calculate PnL using the provider's unscaled units.
      holding.avgBuyUsd = round(cost.averageBuyPriceUsd / multiplier);
      if (balance.priceUsd !== undefined) {
        holding.pnlUsd = round((balance.priceUsd - cost.averageBuyPriceUsd) * balance.balance);
      }
    }
    return holding;
  }));

  holdings.sort((a, b) => b.valueUsd - a.valueUsd);

  const data: WalletSummary = {
    address: balances.address || address,
    totalUsd: round(holdings.reduce((sum, holding) => sum + holding.valueUsd, 0)),
    holdings,
    updatedAt: balances.updatedAt ?? nowIso(),
  };

  return sendContract(c, WalletResponse, { data, meta: meta(services.stale.isStale) });
}
