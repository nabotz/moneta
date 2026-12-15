export const JAR_PULSE_REFRESH_INTERVAL_MS = 60_000

export function shouldRefreshJarPulse(lastRefreshAt: number | undefined, now = Date.now()) {
  return lastRefreshAt === undefined || now - lastRefreshAt >= JAR_PULSE_REFRESH_INTERVAL_MS
}
