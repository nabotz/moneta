import { MAX_IMAGE_BYTES, type ScanRequest } from '@moneta/shared'

export const MAX_SCAN_EDGE = 1024

export type ScanPhoto = {
  uri: string
  source: 'camera' | 'gallery' | 'sample'
}

export class ScanImageError extends Error {}

export function scanImageInputUri({ uri, source }: ScanPhoto, androidPackage?: string) {
  if (source === 'sample' && androidPackage && /^[a-z0-9_]+$/.test(uri)) {
    return `android.resource://${androidPackage}/drawable/${uri}`
  }
  return uri
}

export function jpegByteLength(base64: string) {
  if (!base64.startsWith('/9j/') || base64.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
    throw new ScanImageError('This photo could not be prepared as a JPEG. Choose another photo.')
  }
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0
  return (base64.length / 4) * 3 - padding
}

export function scanRequest(imageBase64: string, width: number, height: number): ScanRequest {
  if (![width, height].every((edge) => Number.isInteger(edge) && edge > 0 && edge <= MAX_SCAN_EDGE)) {
    throw new ScanImageError('This photo could not be resized. Choose another photo.')
  }
  if (jpegByteLength(imageBase64) > MAX_IMAGE_BYTES) {
    throw new ScanImageError('This photo is still too large after resizing. Choose another photo.')
  }
  return { imageBase64, mimeType: 'image/jpeg', currency: 'usd' }
}
