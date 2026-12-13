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

export class MonetaTimeoutError extends MonetaApiError {
  constructor() {
    super('The request timed out. Check your connection and try again.', true)
    this.name = 'MonetaTimeoutError'
  }
}
