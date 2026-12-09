import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ScanAiBinding } from '../../apps/proxy/src/env';

// Wrangler's local proxy cannot serialize an AbortSignal with the RPC arguments.
type RemoteAi = {
  run: (
    ...args: [model: Parameters<ScanAiBinding['run']>[0], input: Parameters<ScanAiBinding['run']>[1]]
  ) => Promise<unknown>;
};

// The scan handler runs in Node. Wrangler supplies only its live Workers AI binding.
export async function openLiveBinding() {
  const dir = await mkdtemp(join(tmpdir(), 'moneta-scan-eval-'));
  try {
    const configPath = join(dir, 'wrangler.toml');
    await writeFile(
      configPath,
      [
        'name = "moneta-scan-eval"',
        'compatibility_date = "2026-12-01"',
        '[ai]',
        'binding = "AI"',
        'remote = true',
        '',
      ].join('\n'),
    );
    process.env.CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV = 'false';
    const { getPlatformProxy } = await import('wrangler');
    const proxy = await getPlatformProxy<{ AI: RemoteAi }>({
      configPath,
      envFiles: [],
      persist: false,
      remoteBindings: true,
    });
    return {
      ai: proxy.env.AI,
      async dispose() {
        try {
          await proxy.dispose();
        } finally {
          await rm(dir, { recursive: true, force: true });
        }
      },
    };
  } catch (error) {
    await rm(dir, { recursive: true, force: true });
    throw error;
  }
}
