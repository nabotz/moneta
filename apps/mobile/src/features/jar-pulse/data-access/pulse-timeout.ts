export async function withPulseTimeout<T>(request: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 12_000)
  try {
    return await request(controller.signal)
  } finally {
    clearTimeout(timeout)
  }
}
