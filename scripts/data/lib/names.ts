/**
 * Name normalisation used to map issuer token names ("NVIDIA xStock",
 * "Netflix - Securitize") and ETF holding descriptions ("APPLE INC") back to
 * Coingecko RWA asset ids.
 */

/** Boilerplate that issuer tokens put after the real brand. */
const TOKEN_SUFFIXES = [
  ' - backpack securities',
  ' - securitize',
  ' (securitize tokenized stock)',
  ' (ondo tokenized)',
  ' (ondo tokenized stock)',
  ' (bstocks tokenized stock)',
  ' (backpack securities)',
  ' (dinari tokenized stock)',
  ' (securitize tokenized stock)',
  ' (st0x tokenized stock)',
  ' (stove tokenized stock)',
  ' (eqx tokenized stock)',
  ' (coinbase tokenized stock)',
  ' (reality)',
  ' tokenized stock',
  ' xstock',
  ' astock',
  ' prestocks',
  ' pre-ipo',
  ' - adr',
];

/** Boilerplate that Coingecko asset names carry ("Alphabet Class A", "SK Hynix - ADR"). */
const ASSET_SUFFIXES = [
  ' - adr',
  ' adr',
  ' (pre-ipo)',
  ' class a',
  ' class b',
  ' class c',
  ' ord shs',
  ' inc.',
  ' inc',
  ' corp.',
  ' corp',
];

export function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function stripSuffixes(value: string, suffixes: string[]): string {
  let out = value.trim();
  let changed = true;
  while (changed) {
    changed = false;
    for (const suffix of suffixes) {
      if (out.toLowerCase().endsWith(suffix)) {
        out = out.slice(0, out.length - suffix.length).trim();
        changed = true;
      }
    }
  }
  return out;
}

/** "NVIDIA xStock" → "nvidia"; "Netflix - Securitize" → "netflix". */
export function tokenCoreName(tokenName: string): string {
  return normalizeName(stripSuffixes(tokenName.replace(/\s*\(.*?\)\s*/g, ' '), TOKEN_SUFFIXES));
}

/** "Alphabet Class A" → "alphabet"; "SK Hynix - ADR" → "sk hynix". */
export function assetCoreName(assetName: string): string {
  return normalizeName(stripSuffixes(assetName, ASSET_SUFFIXES));
}

/**
 * True when a token's name plausibly names this asset. Exact core match wins;
 * otherwise a single-word prefix on either side ("SanDisk Corporation" vs
 * "SanDisk"), guarded by a 4-character minimum to avoid "sea" matching "seat".
 */
export function namesMatch(tokenName: string, assetName: string): boolean {
  const token = tokenCoreName(tokenName);
  const asset = assetCoreName(assetName);
  if (!token || !asset) return false;
  if (token === asset) return true;
  if (Math.min(token.length, asset.length) < 4) return false;
  return token.startsWith(`${asset} `) || asset.startsWith(`${token} `);
}

/** Infer the leverage or inverse warning when an ETF profile is unavailable. */
export function isLeveragedEtf(name: string): boolean {
  // Bond duration and futures tenor also use "short" in product names.
  const strategy = name.replace(/\b(?:ultra[- ]+)?short[- ]+(?:term|duration|maturity|income)\b/gi, ' ');
  return /\b(?:[23](?:\.0)?x|ultra|ultrapro|ultrashort|bull|bear|inverse|short)\b/i.test(strategy)
    || /\bdaily\b.*\blong\b/i.test(strategy);
}

/**
 * ETF holding symbols → catalog symbols. Alpha Vantage uses the exchange
 * ticker; Coingecko RWA symbols are usually the same, with a few share-class
 * variants (GOOG vs GOOGL) that we let the caller resolve by name.
 */
export function normalizeSymbol(value: string): string {
  return value.trim().toUpperCase().replace(/[^A-Z0-9.]/g, '');
}

/** Holding descriptions in Alpha Vantage are shouty: "APPLE INC" → "Apple". */
export function titleCaseHolding(description: string): string {
  const cleaned = description
    .replace(/\s+/g, ' ')
    .replace(/\b(N\/A|n\/a|NA)\b/g, '')
    .trim();
  if (!cleaned) return '';
  return cleaned
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .replace(/\b(Inc|Corp|Corporation|Co|Ltd|Plc|Nv|Sa|Ag|The)\b\.?/gi, (m) => m);
}
