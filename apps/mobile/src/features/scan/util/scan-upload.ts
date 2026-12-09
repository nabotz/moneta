import type { ScanRequest, ScanResult } from '@moneta/shared'

import { MonetaApiError } from '../../api/data-access/moneta-api'
import { ScanImageError, type ScanPhoto } from './scan-image'

export type ScanUploadState =
  | { status: 'idle' | 'preparing' | 'uploading' }
  | { status: 'success'; result: ScanResult; isSampleData: boolean }
  | { status: 'error'; message: string; retryable: boolean }

function uploadFailure(error: unknown, preparing: boolean): Extract<ScanUploadState, { status: 'error' }> {
  if (error instanceof ScanImageError) return { status: 'error', message: error.message, retryable: false }
  if (preparing) {
    return { status: 'error', message: 'Moneta could not read this photo. Choose another photo.', retryable: false }
  }
  if (error instanceof MonetaApiError) {
    if (error.status === 429) {
      return { status: 'error', message: 'You reached the daily scan limit. Try again tomorrow.', retryable: false }
    }
    if (error.status === 400 || error.status === 413 || error.status === 415) {
      return {
        status: 'error',
        message:
          error.status === 413
            ? 'This photo is too large. Choose another photo.'
            : 'Moneta could not scan this photo. Choose a different photo.',
        retryable: false,
      }
    }
    return {
      status: 'error',
      message: error.retryable
        ? 'The scan service could not finish. Try again.'
        : 'Scanning is unavailable. Try later.',
      retryable: error.retryable,
    }
  }
  return { status: 'error', message: 'Check your internet connection, then try again.', retryable: true }
}

type UploadOptions = {
  isSampleData: boolean
  prepare(photo: ScanPhoto): Promise<ScanRequest>
  send(input: ScanRequest): Promise<{ data: ScanResult }>
  update(state: ScanUploadState): void
}

export function createScanUpload() {
  let active: symbol | undefined

  return {
    invalidate() {
      active = undefined
    },
    async run(photo: ScanPhoto, { isSampleData, prepare, send, update }: UploadOptions) {
      if (active) return
      if (isSampleData && photo.source !== 'sample') {
        update({ status: 'error', message: 'Try the bundled photo in this sample-data build.', retryable: false })
        return
      }

      const request = Symbol()
      active = request
      let input: ScanRequest | undefined
      let preparing = true
      update({ status: 'preparing' })
      try {
        input = await prepare(photo)
        if (active !== request) return
        preparing = false
        update({ status: 'uploading' })
        const response = await send(input)
        if (active === request) update({ status: 'success', result: response.data, isSampleData })
      } catch (error) {
        if (active === request) update(uploadFailure(error, preparing))
      } finally {
        // The mutation cache keeps its variables after settlement. Drop the photo bytes from them.
        if (input) input.imageBase64 = ''
        if (active === request) active = undefined
      }
    },
  }
}
