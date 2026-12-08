// Realistic fixtures for building screens and proxy tests before live data exists.
// Mints/coin ids/liquidity are real values observed 7 Dec 2026; prices are illustrative.
import {
  ATTRIBUTION,
  CONTRACT_VERSION,
  type AssetDetail,
  type CatalogItem,
  type EtfProfile,
  type Recap,
  type ScanResult,
  type WalletSummary,
} from './schemas';

const meta = { attribution: ATTRIBUTION, contractVersion: CONTRACT_VERSION } as const;
const now = '2026-12-07T06:00:00.000Z';

const q = (price: number, change24h: number, change7d: number, liquidityUsd: number) => ({
  price,
  currency: 'usd' as const,
  change24h,
  change7d,
  buyable: liquidityUsd >= 100_000,
  liquidityUsd,
  updatedAt: now,
});

export const catalogItems: CatalogItem[] = [
  {
    id: 'apple',
    symbol: 'AAPL',
    name: 'Apple',
    type: 'stock',
    aliases: ['iPhone', 'iPad', 'MacBook', 'AirPods', 'Apple Watch'],
    sector: 'Information Technology',
    solana: {
      mint: 'XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp',
      issuer: 'xStocks',
      coinId: 'apple-xstock',
      liquidityUsd: 455_153,
      buyable: true,
      tokenProgram: 'token-2022',
      decimals: 8,
    },
    quote: q(347.51, 0.8, 2.1, 455_153),
  },
  {
    id: 'nvidia',
    symbol: 'NVDA',
    name: 'Nvidia',
    type: 'stock',
    aliases: ['GeForce', 'RTX'],
    sector: 'Information Technology',
    solana: {
      mint: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
      issuer: 'xStocks',
      coinId: 'nvidia-xstock',
      liquidityUsd: 3_901_517,
      buyable: true,
      tokenProgram: 'token-2022',
      decimals: 8,
    },
    quote: q(135.58, 1.4, -4.2, 3_901_517),
  },
  {
    id: 'micron-technology',
    symbol: 'MU',
    name: 'Micron Technology',
    type: 'stock',
    aliases: ['Crucial'],
    sector: 'Information Technology',
    solana: {
      mint: 'MUxEsUKSMACyw5fZf68wxf5FLnZVhtU9CwH8uNNGay1',
      issuer: 'Backpack Securities', // Backpack beats xStocks on liquidity for MU
      coinId: 'micron-technology-backpack-securities',
      liquidityUsd: 1_848_406,
      buyable: true,
      tokenProgram: 'token-2022',
      decimals: 6, // verified onchain 8 Dec; xStocks use 8
    },
    quote: q(705.67, -0.6, 3.4, 1_848_406),
  },
  {
    id: 'broadcom',
    symbol: 'AVGO',
    name: 'Broadcom',
    type: 'stock',
    aliases: [],
    sector: 'Information Technology',
    solana: {
      mint: 'XsgSaSvNSqLTtFuyWPBhK9196Xb9Bbdyjj4fH3cPJGo',
      issuer: 'xStocks',
      coinId: 'broadcom-xstock',
      liquidityUsd: 261_292,
      buyable: true,
      tokenProgram: 'token-2022',
      decimals: 8,
    },
    quote: q(312.98, 0.3, 1.1, 261_292),
  },
  {
    id: 'invesco-qqq-etf',
    symbol: 'QQQ',
    name: 'Invesco QQQ ETF',
    type: 'etf',
    aliases: ['Nasdaq 100'],
    leveraged: false,
    solana: {
      mint: 'Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ',
      issuer: 'xStocks',
      coinId: 'nasdaq-xstock',
      liquidityUsd: 1_762_729,
      buyable: true,
      tokenProgram: 'token-2022',
      decimals: 8,
    },
    quote: q(653.29, 0.2, -2.1, 1_762_729),
  },
  {
    id: 'gold',
    symbol: 'XAU',
    name: 'Gold',
    type: 'commodity',
    aliases: ['jewelry', 'gold bar'],
    solana: {
      mint: 'AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P',
      issuer: 'Tether',
      coinId: 'tether-gold-tokens',
      liquidityUsd: 793_427,
      buyable: true,
      tokenProgram: 'spl-token',
      decimals: 6,
    },
    quote: q(3734.45, -0.45, 0.9, 793_427),
  },
  {
    id: 'walmart',
    symbol: 'WMT',
    name: 'Walmart',
    type: 'stock',
    aliases: [],
    sector: 'Consumer Staples',
    solana: null, // not tradable on Solana in our scan
    quote: null,
  },
];

const byId = Object.fromEntries(catalogItems.map((c) => [c.id, c]));

export const scanResult: ScanResult = {
  scanId: 'scan_demo_iphone',
  seen: [
    { label: 'smartphone', confidence: 0.97 },
    { label: 'Apple iPhone', confidence: 0.91 },
  ],
  companies: [
    {
      assetId: 'apple',
      symbol: 'AAPL',
      name: 'Apple',
      relation: 'makes',
      why: 'Apple designs and sells the iPhone.',
      confidence: 0.95,
      quote: byId.apple.quote,
    },
    {
      assetId: 'broadcom',
      symbol: 'AVGO',
      name: 'Broadcom',
      relation: 'supplier',
      why: 'Broadcom supplies wireless and connectivity chips used in iPhones.',
      confidence: 0.72,
      quote: byId.broadcom.quote,
    },
    {
      assetId: 'micron-technology',
      symbol: 'MU',
      name: 'Micron Technology',
      relation: 'supplier',
      why: 'Micron makes memory chips like the ones inside smartphones.',
      confidence: 0.58,
      quote: byId['micron-technology'].quote,
    },
  ],
};

export const qqqProfile: EtfProfile = {
  netAssetsUsd: 462_400_000_000,
  expenseRatio: 0.0018,
  dividendYield: 0.0045,
  leveraged: false,
  sectors: [
    { sector: 'Information Technology', weight: 0.521 },
    { sector: 'Communication Services', weight: 0.154 },
    { sector: 'Consumer Discretionary', weight: 0.115 },
    { sector: 'Consumer Staples', weight: 0.07 },
    { sector: 'Health Care', weight: 0.052 },
  ],
  holdings: [
    { symbol: 'AAPL', name: 'Apple Inc', weight: 0.0863, assetId: 'apple' },
    { symbol: 'NVDA', name: 'Nvidia Corp', weight: 0.0616, assetId: 'nvidia' },
    { symbol: 'MSFT', name: 'Microsoft Corp', weight: 0.0596 },
  ],
  updatedAt: '2026-12-04T00:01:00.000Z',
};

const day = 86_400_000;
const t0 = Date.parse(now) - 6 * day;
export const nvidiaDetail: AssetDetail = {
  ...byId.nvidia,
  quote: byId.nvidia.quote,
  chart: {
    range: '7d',
    points: [141.5, 139.9, 138.2, 136.8, 137.4, 134.9, 135.58].map((p, i) => ({ t: t0 + i * day, p })),
  },
  whyItMoved: [
    {
      title: 'Nvidia H200 chips reportedly acquired despite US export restrictions',
      summary: 'Reports of restricted chips reaching a China-linked buyer raise regulatory risk for Nvidia.',
      postedAt: '2026-12-05T09:12:00.000Z',
    },
    {
      title: 'NVIDIA xStock (NVDAx) tokenized balance adjustment announced',
      summary: 'A dividend was reinvested into NVDAx holders through a balance multiplier update.',
      postedAt: '2026-12-01T22:56:00.000Z',
    },
  ],
  holdersOnchain: 235_802,
  risk: {
    freezable: true,
    pausable: true,
    note: 'The issuer can freeze or pause this token, as regulated tokenized stocks usually allow.',
  },
};

export const walletSummary: WalletSummary = {
  address: 'MoNeTaDemoWa11et1111111111111111111111111111',
  totalUsd: 84.12,
  holdings: [
    { assetId: 'nvidia', symbol: 'NVDA', mint: byId.nvidia.solana!.mint, amount: 0.3, valueUsd: 40.67, avgBuyUsd: 138.2, pnlUsd: -0.79 },
    { assetId: 'apple', symbol: 'AAPL', mint: byId.apple.solana!.mint, amount: 0.125, valueUsd: 43.45, avgBuyUsd: 340.1, pnlUsd: 0.93 },
  ],
  updatedAt: now,
};

export const recap: Recap = {
  address: walletSummary.address,
  weekChangePct: -1.1,
  items: [
    { assetId: 'nvidia', symbol: 'NVDA', change7d: -4.2, topInsight: nvidiaDetail.whyItMoved[0] },
    { assetId: 'apple', symbol: 'AAPL', change7d: 2.1, topInsight: null },
  ],
};

/** Full response bodies as the proxy returns them. */
export const responses = {
  catalog: { data: catalogItems, meta },
  scan: { data: scanResult, meta },
  assetNvidia: { data: nvidiaDetail, meta },
  etfQqq: { data: { assetId: 'invesco-qqq-etf', profile: qqqProfile, quote: byId['invesco-qqq-etf'].quote }, meta },
  wallet: { data: walletSummary, meta },
  recap: { data: recap, meta },
  health: { ok: true as const, version: '0.1.0', contractVersion: CONTRACT_VERSION },
};
