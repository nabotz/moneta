/** A proxy error with user-facing copy and a retry decision. */
export class MonetaApiError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
    readonly status?: number,
  ) {
    super(message)
    this.name = 'MonetaApiError'
  }
}
