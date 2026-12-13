import { CatalogResponse } from '@moneta/shared';
import { test } from 'vitest';
import { createApp } from '../src/app';
import { EdgeCache } from '../src/cache';
import { catalogJson } from '../src/data.generated';
import { MockEdgeCache } from './mock-edge-cache';
import { createMockFetch } from './mock-fetch';

if (!catalogJson) throw new Error('Run npm run embed before benchmarking the bundled catalog.');

const mock = createMockFetch();
const app = createApp({
  cache: new EdgeCache(new MockEdgeCache() as unknown as Cache),
  env: { COINGECKO_API_KEY: 'fixture' },
  fetchImpl: mock.fetch,
  rateLimit: false,
});

const initial = await app.request('/catalog');
const bytes = await initial.arrayBuffer();
const { data } = CatalogResponse.parse(JSON.parse(new TextDecoder().decode(bytes)));
console.log(`Catalog fixture: ${data.length} rows, ${bytes.byteLength} response bytes`);

test('GET /catalog with a warmed cache', async ({ bench }) => {
  await bench('route through response creation', async () => {
    const response = await app.request('/catalog');
    if (!response.ok) throw new Error(`Unexpected catalog status ${response.status}`);
  }).run();
});
