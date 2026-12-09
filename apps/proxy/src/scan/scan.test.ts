import { ApiError, ScanResponse } from '@moneta/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { handleScan } from './index';
import { GEMINI_BASE_URL, analyzePhoto } from './vision';

const env = { VISION_API_KEY: 'test-key', VISION_MODEL: 'gemini-3.5-flash-lite' };
const imageBase64 = '/9j/2Q=='; // Signature bytes used only with mocked vision.
const vision = {
  seen: [{ label: 'iPhone', confidence: 0.99 }],
  companies: [
    {
      name: 'Made-up Apple name',
      ticker: 'AAPL',
      relation: 'makes',
      why: 'Apple makes the iPhone shown.',
      confidence: 1,
    },
  ],
};
const completion = (result: unknown) => Response.json({ choices: [{ message: { content: JSON.stringify(result) } }] });
const body = (image = imageBase64) => JSON.stringify({ imageBase64: image, mimeType: 'image/jpeg' });
const request = (requestBody = body()) => new Request('https://proxy.test/scan', { method: 'POST', body: requestBody });

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Gemini scan client', () => {
  it('sends a multimodal structured request to Google and retries invalid JSON only once', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ choices: [{ message: { content: 'not json' } }] }))
      .mockResolvedValueOnce(completion(vision));
    expect(await analyzePhoto(imageBase64, env, { fetchImpl })).toEqual(vision);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const [url, init] = fetchImpl.mock.calls[0];
    const payload = JSON.parse(String(init?.body));
    expect(url).toBe(`${GEMINI_BASE_URL}/chat/completions`);
    expect(init?.redirect).toBe('manual');
    expect(payload.response_format.type).toBe('json_schema');
    expect(payload.messages[1].content[0].image_url.url).toBe(`data:image/jpeg;base64,${imageBase64}`);
  });

  it('rejects a Gemini redirect without resending the photo or key', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(Response.redirect('https://example.invalid/', 302));

    await expect(analyzePhoto(imageBase64, env, { fetchImpl })).rejects.toMatchObject({
      kind: 'upstream',
      upstreamStatus: 302,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl.mock.calls[0][1]?.redirect).toBe('manual');
  });

  it('retries with prompt-only JSON if Gemini rejects the response format', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ error: { message: 'Unsupported response_format' } }, { status: 400 }))
      .mockResolvedValueOnce(completion(vision));
    expect(await analyzePhoto(imageBase64, env, { fetchImpl })).toEqual(vision);
    expect(JSON.parse(String(fetchImpl.mock.calls[1][1]?.body))).not.toHaveProperty('response_format');
  });

  it('limits schema-invalid output to two attempts and refuses a foreign host', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => completion({ seen: [], companies: [{ confidence: 1.5 }] }));
    await expect(analyzePhoto(imageBase64, env, { fetchImpl })).rejects.toMatchObject({ kind: 'invalid_output' });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    await expect(
      analyzePhoto(imageBase64, { ...env, VISION_BASE_URL: `${GEMINI_BASE_URL}.invalid` }, { fetchImpl }),
    ).rejects.toMatchObject({ kind: 'config' });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('times out after 12 seconds and does not retry an aborted request', async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn<typeof fetch>(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('upstream details')), { once: true });
        }),
    );
    const scan = analyzePhoto(imageBase64, env, { fetchImpl });
    const check = expect(scan).rejects.toMatchObject({ kind: 'timeout' });
    await vi.advanceTimersByTimeAsync(12_000);
    await check;
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});

describe('registered POST /scan', () => {
  it('returns a catalog-validated envelope and batches matched quotes', async () => {
    const market = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        Response.json([{ id: 'apple', tokenized_market_data: { current_price: 120, price_change_percentage_24h: 2 } }]),
      );
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(completion(vision)));
    const app = createApp({ env: { ...env, COINGECKO_API_KEY: 'test-cg' }, rateLimit: false, fetchImpl: market });
    const response = await app.fetch(request());
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const result = ScanResponse.parse(await response.json());
    expect(result.meta.attribution).toBe('Data by CoinGecko API');
    expect(result.data.companies).toMatchObject([{ assetId: 'apple', symbol: 'AAPL', quote: { price: 120 } }]);
    expect(market).toHaveBeenCalledTimes(1);
  });

  it('returns null quotes when market data fails and keeps fallback catalog-valid', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(completion(vision))
        .mockResolvedValueOnce(completion({ seen: [{ label: 'empty box', confidence: 1 }], companies: [] })),
    );
    const failingMarket = vi.fn<typeof fetch>().mockResolvedValue(Response.json({}, { status: 403 }));
    const app = createApp({
      env: { ...env, COINGECKO_API_KEY: 'test-cg' },
      rateLimit: false,
      fetchImpl: failingMarket,
    });
    const matching = ScanResponse.parse(await (await app.fetch(request())).json());
    expect(matching.data.companies[0].quote).toBeNull();
    const fallback = ScanResponse.parse(await (await app.fetch(request())).json());
    expect(fallback.data.companies).toEqual([]);
    expect(fallback.data.fallback?.assetIds).toContain('invesco-qqq-etf');
    expect(failingMarket).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid JPEG payloads and oversized decoded images before calling vision', async () => {
    const analyze = vi.fn<typeof analyzePhoto>();
    const oversized = '/9j/' + 'A'.repeat(1_333_332);
    const options = { analyze };
    expect((await handleScan(request(body(oversized)), env, options)).status).toBe(413);
    expect((await handleScan(request(body()), env, { ...options, maxBodyBytes: 12 })).status).toBe(413);
    expect((await handleScan(request(body('aGVsbG8=')), env, options)).status).toBe(400);
    expect((await handleScan(request(body('/9j/A\n')), env, options)).status).toBe(400);
    expect(analyze).not.toHaveBeenCalled();
  });

  it('maps sanitized upstream and missing configuration errors to the contract', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ error: { message: 'sensitive provider details' } }, { status: 429 }));
    vi.stubGlobal('fetch', fetchImpl);
    const response = await handleScan(request(), env);
    const result = ApiError.parse(await response.json());
    expect(response.status).toBe(502);
    expect(result.error).toMatchObject({ code: 'vision_failed', retryable: true });
    expect(result.error.message).not.toContain('sensitive');
    const missing = await handleScan(request(), {});
    expect(missing.status).toBe(503);
    expect(ApiError.parse(await missing.json()).error).toMatchObject({ code: 'vision_failed', retryable: false });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
