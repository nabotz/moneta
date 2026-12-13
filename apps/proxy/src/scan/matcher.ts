import type { CatalogEntry, ScanResult } from '@moneta/shared';
import { z } from 'zod';
import type { VisionResult } from './vision';

const MIN_NAME_SIMILARITY = 0.88;
const DEFAULT_THEME = 'no-brand-fallback';
const themeSchema = z.object({ theme: z.string(), keywords: z.array(z.string()), assetIds: z.array(z.string()) });

type Company = VisionResult['companies'][number];
type Match = { entry: CatalogEntry; company: Company };

function words(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/\p{M}|['’]/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function companyName(value: string): string {
  return words(value)
    .replace(/(?: (?:incorporated|inc|corporation|corp|company|co|limited|ltd|plc|llc|group|holdings))+$/, '')
    .replace(/ /g, '');
}

function editDistance(left: string, right: string): number {
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  let current = new Array<number>(right.length + 1);
  for (let i = 1; i <= left.length; i += 1) {
    current[0] = i;
    for (let j = 1; j <= right.length; j += 1) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + Number(left[i - 1] !== right[j - 1]),
      );
    }
    [previous, current] = [current, previous];
  }
  return previous[right.length];
}

/** A null entry marks a collision that cannot be resolved safely from this field alone. */
function index(map: Map<string, CatalogEntry | null>, key: string, entry: CatalogEntry) {
  if (key && !map.has(key)) map.set(key, entry);
  else if (key && map.get(key)?.id !== entry.id) map.set(key, null);
}

const rank = ({ entry, company }: Match) => company.confidence * (entry.solana?.buyable ? 1 : 0.6);

export function createMatcher(
  catalog: readonly CatalogEntry[],
  aliasesJson: unknown,
  themesJson: unknown,
  minNameSimilarity = MIN_NAME_SIMILARITY,
) {
  const byId = new Map(catalog.map((entry) => [entry.id, entry]));
  const tickers = new Map<string, CatalogEntry | null>();
  const aliases = new Map<string, CatalogEntry | null>();
  const names = new Map<string, CatalogEntry | null>();
  for (const entry of catalog) {
    index(tickers, entry.symbol.trim().toUpperCase(), entry);
    index(names, companyName(entry.name), entry);
    for (const alias of entry.aliases) index(aliases, words(alias), entry);
  }

  const explicitAliases = new Map<string, CatalogEntry | null>();
  if (aliasesJson && typeof aliasesJson === 'object' && !Array.isArray(aliasesJson)) {
    for (const [alias, id] of Object.entries(aliasesJson as Record<string, unknown>)) {
      const entry = typeof id === 'string' ? byId.get(id) : undefined;
      if (entry) index(explicitAliases, words(alias), entry);
    }
  }
  for (const [alias, entry] of explicitAliases) aliases.set(alias, entry);

  const themes = (Array.isArray(themesJson) ? themesJson : []).flatMap((raw) => {
    const parsed = themeSchema.safeParse(raw);
    if (!parsed.success) return [];
    const { theme, keywords, assetIds } = parsed.data;
    const validIds = [...new Set(assetIds)].filter((id) => byId.has(id)).slice(0, 5);
    return validIds.length ? [{ theme, keywords: keywords.map(words).filter(Boolean), assetIds: validIds }] : [];
  });
  const defaultIds =
    themes.find(({ theme }) => theme === DEFAULT_THEME)?.assetIds ??
    ['spdr-s-p-500-etf-trust', 'invesco-qqq-etf'].filter((id) => byId.has(id));

  function fuzzyName(input: string): CatalogEntry | undefined {
    const normalized = companyName(input);
    if (names.has(normalized)) return names.get(normalized) ?? undefined;
    if (normalized.length < 6) return undefined;

    let bestScore = 0;
    let best: CatalogEntry | undefined;
    for (const [name, entry] of names) {
      const length = Math.max(name.length, normalized.length);
      if (name.length < 6 || 1 - Math.abs(name.length - normalized.length) / length < minNameSimilarity) continue;
      const score = 1 - editDistance(normalized, name) / length;
      if (score < minNameSimilarity || score < bestScore) continue;
      best = score > bestScore ? (entry ?? undefined) : undefined;
      bestScore = score;
    }
    return best;
  }

  function matchCompanies(companies: VisionResult['companies']): Match[] {
    const matches = new Map<string, Match>();
    for (const company of companies) {
      const ticker = company.ticker?.replace(/^\$/, '').toUpperCase() ?? '';
      const entry =
        tickers.get(ticker) ??
        aliases.get(words(company.name)) ??
        aliases.get(words(ticker)) ??
        fuzzyName(company.name);
      if (!entry) continue;
      const prior = matches.get(entry.id);
      if (!prior || company.confidence > prior.company.confidence) matches.set(entry.id, { entry, company });
    }
    return [...matches.values()].sort((left, right) => rank(right) - rank(left)).slice(0, 5);
  }

  function fallbackFor(seen: VisionResult['seen']): { fallback: ScanResult['fallback']; score: number } {
    const labels = seen.map(({ label, confidence }) => ({ label: ` ${words(label)} `, confidence }));
    let matchedTheme: (typeof themes)[number] | undefined;
    let bestScore = 0;
    for (const theme of themes) {
      if (theme.theme === DEFAULT_THEME) continue;
      for (const keyword of theme.keywords) {
        for (const { label, confidence } of labels) {
          if (!label.includes(` ${keyword} `) && !label.includes(` ${keyword}s `) && !label.includes(` ${keyword}es `))
            continue;
          const score = confidence * (1 + 0.5 * (keyword.split(' ').length - 1));
          if (score > bestScore) {
            matchedTheme = theme;
            bestScore = score;
          }
        }
      }
    }
    if (matchedTheme) {
      return {
        fallback: {
          reason: 'No specific company matched the catalog. Explore assets related to what the photo shows.',
          assetIds: matchedTheme.assetIds,
        },
        score: 1 + bestScore,
      };
    }
    return {
      fallback: defaultIds.length
        ? { reason: 'No specific company matched the catalog. Explore broad-market funds.', assetIds: defaultIds }
        : undefined,
      score: Math.max(0, ...seen.map(({ confidence }) => confidence)),
    };
  }

  return { matchCompanies, fallbackFor };
}
