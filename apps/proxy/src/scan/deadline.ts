export const SCAN_TIMEOUT_MS = 10_000;

export class DeadlineExceeded extends Error {}

export async function beforeDeadline<T>(deadline: number, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const remaining = deadline - Date.now();
  if (remaining <= 0) throw new DeadlineExceeded();

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new DeadlineExceeded());
      controller.abort();
    }, remaining);
  });
  try {
    const result = await Promise.race([timeout, run(controller.signal)]);
    if (Date.now() >= deadline) {
      controller.abort();
      throw new DeadlineExceeded();
    }
    return result;
  } finally {
    clearTimeout(timer);
  }
}
