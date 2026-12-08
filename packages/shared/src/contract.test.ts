import { describe, expect, it } from 'vitest';
import {
  AssetDetailResponse,
  CatalogResponse,
  EtfResponse,
  HealthResponse,
  RecapResponse,
  ScanResponse,
  WalletResponse,
} from './schemas';
import { responses } from './fixtures';

describe('fixtures match contract v1', () => {
  it.each([
    ['catalog', CatalogResponse, responses.catalog],
    ['scan', ScanResponse, responses.scan],
    ['asset', AssetDetailResponse, responses.assetNvidia],
    ['etf', EtfResponse, responses.etfQqq],
    ['wallet', WalletResponse, responses.wallet],
    ['recap', RecapResponse, responses.recap],
    ['health', HealthResponse, responses.health],
  ])('%s', (_name, schema, body) => {
    const r = schema.safeParse(body);
    expect(r.success, r.success ? '' : JSON.stringify(r.error.issues, null, 2)).toBe(true);
  });

  it('scan results only reference catalog ids', () => {
    const ids = new Set(responses.catalog.data.map((c) => c.id));
    for (const c of responses.scan.data.companies) expect(ids.has(c.assetId)).toBe(true);
  });
});
