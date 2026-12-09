import { ApiError, ScanResponse } from '@moneta/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import type { ScanAiBinding } from '../env';
import { handleScan } from './index';
import { GEMINI_BASE_URL, GEMINI_MODEL, WORKERS_AI_MODEL, analyzePhoto } from './vision';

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
const modelOutput = (result: unknown) => ({
  choices: [{ message: { content: JSON.stringify(result) } }],
});
const completion = (result: unknown) => Response.json(modelOutput(result));
const busy = () => new Response('sensitive provider details', { status: 503 });
const aiRun = () => vi.fn<ScanAiBinding['run']>().mockResolvedValue(modelOutput(vision));
const body = (image = imageBase64) => JSON.stringify({ imageBase64: image, mimeType: 'image/jpeg' });
const request = (requestBody = body()) => new Request('https://proxy.test/scan', { method: 'POST', body: requestBody });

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
    const run = aiRun();

    await expect(analyzePhoto(imageBase64, { ...env, AI: { run } }, { fetchImpl })).rejects.toMatchObject({
      kind: 'redirect',
      upstreamStatus: 302,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl.mock.calls[0][1]?.redirect).toBe('manual');
    expect(run).not.toHaveBeenCalled();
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
    const run = aiRun();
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
    expect(run).not.toHaveBeenCalled();
  });

  it('starts exactly one Workers AI vision call after two Gemini timeouts', async () => {
    vi.useFakeTimers();
    const run = aiRun();
    const fetchImpl = vi.fn<typeof fetch>(() => new Promise(() => {}));
    const scan = analyzePhoto(imageBase64, { ...env, AI: { run } }, { fetchImpl });
    await vi.advanceTimersByTimeAsync(5199);
    expect(run).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await expect(scan).resolves.toEqual(vision);
    expect(fetchImpl.mock.calls.map(([, init]) => init?.signal?.aborted)).toEqual([true, true]);
    expect(run).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledWith(
      WORKERS_AI_MODEL,
      expect.objectContaining({
        messages: expect.arrayContaining([
          {
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
              },
            ],
          },
        ]),
        chat_template_kwargs: { enable_thinking: false },
        max_completion_tokens: 1024,
      }),
      { signal: expect.any(AbortSignal) },
    );
  });

  it.each([400, 401, 403, 404, 429, 500, 502, 504])('fails closed on Gemini HTTP %s', async (status) => {
    const run = aiRun();
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ error: { message: 'request rejected' } }, { status }));
    await expect(analyzePhoto(imageBase64, { ...env, AI: { run } }, { fetchImpl })).rejects.toMatchObject({
      kind: 'upstream',
      upstreamStatus: status,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(run).not.toHaveBeenCalled();
  });

  it('does not switch providers after a schema-only retry or a failed config check', async () => {
    const run = aiRun();
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ error: { message: 'Unsupported response_format' } }, { status: 400 }))
      .mockResolvedValueOnce(busy());
    const bindings = { ...env, AI: { run } };
    await expect(analyzePhoto(imageBase64, bindings, { fetchImpl })).rejects.toMatchObject({ upstreamStatus: 503 });
    await expect(
      analyzePhoto(imageBase64, { ...bindings, VISION_API_KEY: undefined }, { fetchImpl }),
    ).rejects.toMatchObject({ kind: 'config' });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(run).not.toHaveBeenCalled();
  });

  it('does not switch providers when the retry returns invalid JSON', async () => {
    const run = aiRun();
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(busy())
      .mockResolvedValueOnce(new Response('invalid body'));
    await expect(analyzePhoto(imageBase64, { ...env, AI: { run } }, { fetchImpl })).rejects.toMatchObject({
      kind: 'invalid_output',
    });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(run).not.toHaveBeenCalled();
  });
});

describe('registered POST /scan', () => {
  it('returns a catalog-validated envelope and batches matched quotes', async () => {
    const market = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json([
        {
          id: 'apple',
          tokenized_market_data: {
            current_price: 120,
            price_change_percentage_24h: 2,
          },
        },
      ]),
    );
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(completion(vision)));
    const app = createApp({
      env: { ...env, COINGECKO_API_KEY: 'test-cg' },
      rateLimit: false,
      fetchImpl: market,
    });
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
        .mockResolvedValueOnce(
          completion({
            seen: [{ label: 'empty box', confidence: 1 }],
            companies: [],
          }),
        ),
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
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(result.error).toMatchObject({
      code: 'vision_failed',
      retryable: true,
    });
    expect(result.error.message).not.toContain('sensitive');
    const missing = await handleScan(request(), {});
    expect(missing.status).toBe(503);
    expect(ApiError.parse(await missing.json()).error).toMatchObject({
      code: 'vision_failed',
      retryable: false,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('matches valid Workers AI output and rejects invalid output without leaking the provider text', async () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const run = aiRun()
      .mockResolvedValueOnce(modelOutput(vision))
      .mockResolvedValueOnce({
        choices: [{ message: { content: 'sensitive unstructured output' } }],
      });
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(async () => busy());
    vi.stubGlobal('fetch', fetchImpl);
    const app = createApp({
      env: { ...env, AI: { run }, ENVIRONMENT: 'production' },
      rateLimit: false,
    });
    const healthy = await app.fetch(request());
    expect(ScanResponse.parse(await healthy.json()).data.companies).toMatchObject([{ assetId: 'apple', quote: null }]);
    const invalid = await app.fetch(request());
    expect(invalid.status).toBe(502);
    expect(invalid.headers.get('cache-control')).toBe('no-store');
    expect(await invalid.text()).not.toContain('sensitive');
    expect(warning.mock.calls).toEqual([
      [
        'vision_scan_failure',
        {
          provider: 'workers_ai',
          kind: 'invalid_output',
          upstreamStatus: null,
        },
      ],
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
    expect(ApiError.parse(await response.json()).error).toMatchObject({
      code: 'vision_failed',
      retryable: true,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('enforces the 10-second response deadline even if Workers AI ignores abort', async () => {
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
    await vi.advanceTimersByTimeAsync(9999);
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
          get: () => new Promise((resolve) => setTimeout(() => resolve(null), 10_001)),
          put: async () => {},
        },
      },
    });
    const pending = app.fetch(request());
    await vi.advanceTimersByTimeAsync(10_000);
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
        RATE_LIMIT: {
          get: async () => null,
          put: async () => {},
        },
      },
    });
    const upload = {
      method: 'POST',
      body: new ReadableStream({ cancel: cancelled }),
      duplex: 'half',
    };
    const pending = app.fetch(new Request('https://proxy.test/scan', upload));
    await vi.advanceTimersByTimeAsync(10_000);
    expect((await pending).status).toBe(504);
    expect(cancelled).toHaveBeenCalledTimes(1);
    const oversized = await app.fetch(
      new Request('https://proxy.test/scan', {
        method: 'POST',
        headers: { 'content-length': '1500001' },
      }),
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
      () => new Promise((resolve) => setTimeout(() => resolve(modelOutput(vision)), 9750)),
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
    await vi.advanceTimersByTimeAsync(9750);
    expect(ScanResponse.parse(await (await slow).json()).data.companies[0].quote).toBeNull();
    expect(market).toHaveBeenCalledTimes(1);
  });
});
