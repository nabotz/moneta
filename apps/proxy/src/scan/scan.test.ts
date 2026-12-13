import { ApiError, ScanResponse } from '@moneta/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { EdgeCache } from '../cache';
import type { Env, ScanAiBinding } from '../env';
import { handleScan } from './index';
import {
  GEMINI_BASE_URL,
  GEMINI_MODEL,
  GEMMA_HEDGE_DELAY_MS,
  WORKERS_AI_MODEL,
  analyzePhoto as hedgePhoto,
  type VisionOptions,
} from './vision';

// Use the reviewed themes even when a clean checkout still has the generated stub.
vi.mock(import('../data.generated'), async (importOriginal) => ({
  ...(await importOriginal()),
  themesJson: (await import('../../../../data/themes.json')).default,
}));

const env = { VISION_API_KEY: 'test-key', VISION_MODEL: GEMINI_MODEL };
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
const modelOutput = (result: unknown) => ({ choices: [{ message: { content: JSON.stringify(result) } }] });
const completion = (result: unknown) => Response.json(modelOutput(result));
const busy = () => new Response('sensitive provider details', { status: 503 });
const aiRun = () => vi.fn<ScanAiBinding['run']>().mockResolvedValue(modelOutput(vision));
const body = (image = imageBase64) => JSON.stringify({ imageBase64: image, mimeType: 'image/jpeg' });
const request = (requestBody = body()) => new Request('https://proxy.test/scan', { method: 'POST', body: requestBody });

function analyzePhoto(image: string, env: Env, options: VisionOptions) {
  return hedgePhoto(
    image,
    env,
    (result) => ({ result, matched: result.companies.length > 0, fallbackScore: 0 }),
    options,
  );
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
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
      kind: 'redirect',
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

  it('returns healthy Gemini and recovers one 503 through Gemini without starting Workers AI', async () => {
    const run = aiRun();
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(completion(vision))
      .mockResolvedValueOnce(busy())
      .mockResolvedValueOnce(completion(vision));
    const bindings = { ...env, AI: { run } };
    await expect(analyzePhoto(imageBase64, bindings, { fetchImpl })).resolves.toEqual(vision);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    await expect(analyzePhoto(imageBase64, bindings, { fetchImpl })).resolves.toEqual(vision);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(fetchImpl.mock.calls[1][1]?.signal).not.toBe(fetchImpl.mock.calls[2][1]?.signal);
    expect(run).not.toHaveBeenCalled();
  });

  it('aborts a first attempt with a stalled body and retries with a fresh signal', async () => {
    vi.useFakeTimers();
    const run = aiRun().mockImplementation(() => new Promise(() => {}));
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockImplementationOnce(
        async (_url, init) =>
          new Response(
            new ReadableStream({
              start(controller) {
                init?.signal?.addEventListener('abort', () => controller.error(new Error('provider details')), {
                  once: true,
                });
              },
            }),
          ),
      )
      .mockResolvedValueOnce(completion(vision));
    const scan = analyzePhoto(imageBase64, { ...env, AI: { run } }, { fetchImpl });
    await vi.advanceTimersByTimeAsync(3200);
    await expect(scan).resolves.toEqual(vision);
    expect(fetchImpl.mock.calls[0][1]?.signal?.aborted).toBe(true);
    expect(fetchImpl.mock.calls[1][1]?.signal?.aborted).toBe(false);
    expect(run.mock.calls[0][2].signal.aborted).toBe(true);
  });

  it('starts exactly one Gemma call at 2.8 seconds and cancels Gemini before its retry', async () => {
    vi.useFakeTimers();
    const run = aiRun();
    const fetchImpl = vi.fn<typeof fetch>(() => new Promise(() => {}));
    const scan = analyzePhoto(imageBase64, { ...env, AI: { run } }, { fetchImpl });
    await vi.advanceTimersByTimeAsync(2799);
    expect(run).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await expect(scan).resolves.toEqual(vision);
    expect(fetchImpl.mock.calls.map(([, init]) => init?.signal?.aborted)).toEqual([true]);
    expect(run).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledWith(
      WORKERS_AI_MODEL,
      expect.objectContaining({
        messages: expect.arrayContaining([
          {
            role: 'user',
            content: [{ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } }],
          },
        ]),
        chat_template_kwargs: { enable_thinking: false },
        max_completion_tokens: 1024,
      }),
      { signal: expect.any(AbortSignal) },
    );
  });

  it.each([400, 401, 403, 404, 429, 500, 502, 504])('limits Gemini HTTP %s to one attempt', async (status) => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ error: { message: 'request rejected' } }, { status }));
    await expect(analyzePhoto(imageBase64, env, { fetchImpl })).rejects.toMatchObject({
      kind: 'upstream',
      upstreamStatus: status,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('preserves retry and configuration errors when Gemini is the only configured provider', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ error: { message: 'Unsupported response_format' } }, { status: 400 }))
      .mockResolvedValueOnce(busy());
    await expect(analyzePhoto(imageBase64, env, { fetchImpl })).rejects.toMatchObject({ upstreamStatus: 503 });
    await expect(analyzePhoto(imageBase64, { ...env, VISION_API_KEY: undefined }, { fetchImpl })).rejects.toMatchObject(
      { kind: 'config' },
    );
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('uses Gemma without waiting for the hedge timer when Gemini exhausts its retry', async () => {
    vi.useFakeTimers();
    const run = aiRun();
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(busy())
      .mockResolvedValueOnce(new Response('invalid body'));
    await expect(analyzePhoto(imageBase64, { ...env, AI: { run } }, { fetchImpl })).resolves.toEqual(vision);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(run).toHaveBeenCalledTimes(1);
  });
});

describe('registered POST /scan', () => {
  it('waits for a catalog match after a valid response containing only an unknown company', async () => {
    vi.useFakeTimers();
    const unknownCompany = { ...vision.companies[0], name: 'Unlisted workshop', ticker: 'UNKNOWN' };
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(completion({ ...vision, companies: [unknownCompany] }));
    const run = aiRun().mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve(modelOutput(vision)), 500)),
    );
    const pending = handleScan(request(), { ...env, AI: { run } }, { vision: { fetchImpl } });
    await vi.advanceTimersByTimeAsync(499);
    expect(run).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(ScanResponse.parse(await (await pending).json()).data.companies).toMatchObject([{ assetId: 'apple' }]);
  });

  describe.each([
    { order: 'Gemini settles first', geminiDelay: 100, checkPendingAt: 100 },
    {
      order: 'Gemma settles first',
      geminiDelay: GEMMA_HEDGE_DELAY_MS + 200,
      checkPendingAt: GEMMA_HEDGE_DELAY_MS + 100,
    },
    {
      order: 'both settle on the same tick',
      geminiDelay: GEMMA_HEDGE_DELAY_MS + 100,
      checkPendingAt: GEMMA_HEDGE_DELAY_MS + 99,
    },
  ])('no catalog match when $order', ({ geminiDelay, checkPendingAt }) => {
    it.each([
      {
        preference: 'Gemini scene-specific fallback over a higher-confidence broad fallback',
        geminiSeen: { label: 'gold bar', confidence: 0.75 },
        gemmaSeen: { label: 'empty box', confidence: 1 },
        winner: 'gold bar',
        fallbackId: 'gold',
      },
      {
        preference: 'Gemma scene-specific fallback over a higher-confidence broad fallback',
        geminiSeen: { label: 'empty box', confidence: 1 },
        gemmaSeen: { label: 'gold bar', confidence: 0.75 },
        winner: 'gold bar',
        fallbackId: 'gold',
      },
      {
        preference: 'Gemini on a scene-specific score tie',
        geminiSeen: { label: 'gold bar', confidence: 0.75 },
        gemmaSeen: { label: 'gold bars', confidence: 0.75 },
        winner: 'gold bar',
        fallbackId: 'gold',
      },
      {
        preference: 'Gemma with a higher scene-specific score',
        geminiSeen: { label: 'gold bar', confidence: 0.6 },
        gemmaSeen: { label: 'gold bars', confidence: 0.9 },
        winner: 'gold bars',
        fallbackId: 'gold',
      },
      {
        preference: 'Gemini on a broad fallback score tie',
        geminiSeen: { label: 'empty box', confidence: 0.75 },
        gemmaSeen: { label: 'bare wall', confidence: 0.75 },
        winner: 'empty box',
        fallbackId: 'invesco-qqq-etf',
      },
    ])('chooses $preference', async ({ geminiSeen, gemmaSeen, winner, fallbackId }) => {
      vi.useFakeTimers();
      const fetchImpl = vi.fn<typeof fetch>(
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve(completion({ seen: [geminiSeen], companies: [] })), geminiDelay);
          }),
      );
      const run = aiRun().mockImplementation(
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve(modelOutput({ seen: [gemmaSeen], companies: [] })), 100);
          }),
      );
      let finished = false;
      const pending = handleScan(request(), { ...env, AI: { run } }, { vision: { fetchImpl } }).then((response) => {
        finished = true;
        return response;
      });
      await vi.advanceTimersByTimeAsync(checkPendingAt);
      expect(finished).toBe(false);
      await vi.advanceTimersByTimeAsync(100);
      expect(finished).toBe(true);
      const result = ScanResponse.parse(await (await pending).json());
      expect(result.data.companies).toEqual([]);
      expect(result.data.seen[0].label).toBe(winner);
      expect(result.data.fallback?.assetIds).toContain(fallbackId);
    });
  });

  it('waits for Gemini when Gemma returns first without a match', async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn<typeof fetch>(
      () => new Promise((resolve) => setTimeout(() => resolve(completion(vision)), 3000)),
    );
    const run = aiRun().mockResolvedValue(modelOutput({ seen: [], companies: [] }));
    const pending = handleScan(request(), { ...env, AI: { run } }, { vision: { fetchImpl } });
    await vi.advanceTimersByTimeAsync(3000);
    expect(run).toHaveBeenCalledTimes(1);
    expect(ScanResponse.parse(await (await pending).json()).data.companies).toMatchObject([{ assetId: 'apple' }]);
  });

  it('returns a valid no-match just before deadline when the other provider ignores cancellation', async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(completion({ seen: [], companies: [] }));
    const run = aiRun().mockImplementation(() => new Promise(() => {}));
    let finished = false;
    const pending = handleScan(request(), { ...env, AI: { run } }, { vision: { fetchImpl } }).then((response) => {
      finished = true;
      return response;
    });
    await vi.advanceTimersByTimeAsync(13_899);
    expect(finished).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(ScanResponse.parse(await (await pending).json()).data.companies).toEqual([]);
    expect(run.mock.calls[0][2].signal.aborted).toBe(true);
  });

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

  it('uses a 24-hour EdgeCache entry for identical JPEG bytes and gets a fresh quote on a hit', async () => {
    const entries = new Map<string, Response>();
    const cache = new EdgeCache({
      match: async (key: string) => entries.get(key)?.clone(),
      put: async (key: string, value: Response) => void entries.set(key, value.clone()),
    } as unknown as Cache);
    let price = 120;
    const market = vi
      .fn<typeof fetch>()
      .mockImplementation(async () =>
        Response.json([{ id: 'apple', tokenized_market_data: { current_price: price } }]),
      );
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(async () => completion(vision));
    vi.stubGlobal('fetch', fetchImpl);
    const app = createApp({
      env: { ...env, COINGECKO_API_KEY: 'test-cg' },
      rateLimit: false,
      fetchImpl: market,
      cache,
    });
    const writes: Promise<unknown>[] = [];
    const ctx = {
      waitUntil(write: Promise<unknown>) {
        writes.push(write);
      },
      passThroughOnException() {},
      props: {},
    };
    const first = ScanResponse.parse(await (await app.fetch(request(), undefined, ctx)).json());
    await Promise.all(writes);
    const [key, stored] = [...entries].find(([key]) => key.includes('recognition-v1'))!;
    const hash = await crypto.subtle.digest('SHA-256', Uint8Array.of(255, 216, 255, 217));
    expect(key).toContain(Buffer.from(hash).toString('hex'));
    expect(stored.headers.get('cache-control')).toBe('public, max-age=86400');
    const record = await stored.clone().json<{ storedAt: number }>();
    expect(record).toEqual({
      storedAt: expect.any(Number),
      ttlSeconds: 86_400,
      value: {
        seen: vision.seen,
        companies: [{ assetId: 'apple', relation: 'makes', why: vision.companies[0].why, confidence: 1 }],
      },
    });

    price = 125;
    vi.spyOn(Date, 'now').mockReturnValue(record.storedAt + 61_000);
    // Removing legal base64 padding leaves the decoded JPEG bytes identical.
    const hit = ScanResponse.parse(await (await app.fetch(request(body('/9j/2Q')), undefined, ctx)).json());
    expect(first.data.companies[0].quote?.price).toBe(120);
    expect(hit.data.companies[0].quote?.price).toBe(125);
    expect(hit.data.scanId).not.toBe(first.data.scanId);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(market).toHaveBeenCalledTimes(2);

    vi.spyOn(Date, 'now').mockReturnValue(record.storedAt + 86_400_000);
    expect((await app.fetch(request(), undefined, ctx)).status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    await Promise.all(writes);

    fetchImpl.mockImplementation(async () => completion({ seen: [], companies: [] }));
    const different = request(body('/9j/2A=='));
    const unmatched = ScanResponse.parse(await (await app.fetch(different, undefined, ctx)).json());
    expect(unmatched.data.companies).toEqual([]);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect([...entries.keys()].filter((key) => key.includes('recognition-v1'))).toHaveLength(1);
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
    const fetchImpl = vi.fn<typeof fetch>();
    const oversized = '/9j/' + 'A'.repeat(1_333_332);
    const options = { vision: { fetchImpl } };
    expect((await handleScan(request(body(oversized)), env, options)).status).toBe(413);
    expect((await handleScan(request(body()), env, { ...options, maxBodyBytes: 12 })).status).toBe(413);
    expect((await handleScan(request(body('aGVsbG8=')), env, options)).status).toBe(400);
    expect((await handleScan(request(body('/9j/A\n')), env, options)).status).toBe(400);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('maps sanitized upstream and missing configuration errors to the contract', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ error: { message: 'sensitive provider details' } }, { status: 429 }));
    vi.stubGlobal('fetch', fetchImpl);
    const response = await handleScan(request(), env);
    const result = ApiError.parse(await response.json());
    expect(response.status).toBe(502);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(result.error).toMatchObject({ code: 'vision_failed', retryable: true });
    expect(result.error.message).not.toContain('sensitive');
    const missing = await handleScan(request(), {});
    expect(missing.status).toBe(503);
    expect(ApiError.parse(await missing.json()).error).toMatchObject({ code: 'vision_failed', retryable: false });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('matches valid Workers AI output and rejects invalid output without leaking the provider text', async () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const run = aiRun()
      .mockResolvedValueOnce(modelOutput(vision))
      .mockResolvedValueOnce({ choices: [{ message: { content: 'sensitive unstructured output' } }] });
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(async () => busy());
    vi.stubGlobal('fetch', fetchImpl);
    const app = createApp({ env: { ...env, AI: { run }, ENVIRONMENT: 'production' }, rateLimit: false });
    const healthy = await app.fetch(request());
    expect(ScanResponse.parse(await healthy.json()).data.companies).toMatchObject([{ assetId: 'apple', quote: null }]);
    const invalid = await app.fetch(request());
    expect(invalid.status).toBe(502);
    expect(invalid.headers.get('cache-control')).toBe('no-store');
    expect(await invalid.text()).not.toContain('sensitive');
    expect(warning.mock.calls).toEqual([
      ['vision_scan_failure', { provider: 'workers_ai', kind: 'invalid_output', upstreamStatus: null }],
    ]);
    expect(fetchImpl).toHaveBeenCalledTimes(4);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('reports missing AI binding only after exhausting the Gemini attempts', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(async () => busy());
    vi.stubGlobal('fetch', fetchImpl);
    const response = await handleScan(request(), env);
    expect(response.status).toBe(503);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(ApiError.parse(await response.json()).error).toMatchObject({ code: 'vision_failed', retryable: true });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('bounds both slow providers within 14 seconds even when they ignore abort', async () => {
    vi.useFakeTimers();
    const run = aiRun().mockImplementation(() => new Promise(() => {}));
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(() => new Promise(() => {})),
    );
    const app = createApp({ env: { ...env, AI: { run } }, rateLimit: false });
    let finished = false;
    const scan = Promise.resolve(app.fetch(request())).then((response) => {
      finished = true;
      return response;
    });
    await vi.advanceTimersByTimeAsync(13_899);
    expect(finished).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    const response = await scan;
    expect(response.status).toBe(504);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(run).toHaveBeenCalledTimes(1);
    expect(run.mock.calls[0][2].signal.aborted).toBe(true);
  });

  it('applies the same hard deadline to a stalled rate limiter and never calls vision afterward', async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetchImpl);
    const app = createApp({
      env: {
        ...env,
        RATE_LIMIT: {
          get: () => new Promise((resolve) => setTimeout(() => resolve(null), 14_001)),
          put: async () => {},
        },
      },
    });
    const pending = app.fetch(request());
    await vi.advanceTimersByTimeAsync(14_000);
    const response = await pending;
    expect(response.status).toBe(504);
    expect(response.headers.get('cache-control')).toBe('no-store');
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('cancels a stalled upload and sets no-store on early rejections', async () => {
    vi.useFakeTimers();
    const cancelled = vi.fn();
    const run = aiRun();
    const app = createApp({
      env: {
        ...env,
        AI: { run },
        ENVIRONMENT: 'production',
        RATE_LIMIT: { get: async () => null, put: async () => {} },
      },
    });
    const upload = { method: 'POST', body: new ReadableStream({ cancel: cancelled }), duplex: 'half' };
    const pending = app.fetch(new Request('https://proxy.test/scan', upload));
    await vi.advanceTimersByTimeAsync(14_000);
    expect((await pending).status).toBe(504);
    expect(cancelled).toHaveBeenCalledTimes(1);
    const oversized = await app.fetch(
      new Request('https://proxy.test/scan', { method: 'POST', headers: { 'content-length': '1500001' } }),
    );
    expect(oversized.status).toBe(413);
    expect(oversized.headers.get('cache-control')).toBe('no-store');
    expect(run).not.toHaveBeenCalled();
  });

  it('soft-bounds slow quotes and skips them when successful vision consumes the quote window', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(completion(vision))
        .mockImplementation(async () => busy()),
    );
    const run = aiRun().mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve(modelOutput(vision)), 13_750)),
    );
    const market = vi.fn<typeof fetch>(() => new Promise(() => {}));
    const app = createApp({
      env: { ...env, AI: { run }, COINGECKO_API_KEY: 'test-cg' },
      rateLimit: false,
      fetchImpl: market,
    });
    const fast = app.fetch(request());
    await vi.advanceTimersByTimeAsync(700);
    expect(ScanResponse.parse(await (await fast).json()).data.companies[0].quote).toBeNull();
    const slow = app.fetch(request());
    await vi.advanceTimersByTimeAsync(13_750);
    expect(ScanResponse.parse(await (await slow).json()).data.companies[0].quote).toBeNull();
    expect(market).toHaveBeenCalledTimes(1);
  });
});
