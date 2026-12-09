import { MAX_IMAGE_BYTES } from '@moneta/shared'
import { Asset } from 'expo-asset'
import { File, Paths } from 'expo-file-system'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'

import { jpegByteLength, MAX_SCAN_EDGE, scanRequest, type ScanPhoto } from '../util/scan-image'

export const sampleImage: number = require('@/assets/scan/phone-apple-01.jpg')
export const samplePhotoSource = 'https://commons.wikimedia.org/wiki/File:Iphone_back.jpg'
export const samplePhotoLicense = 'https://creativecommons.org/licenses/by-sa/4.0'

export async function loadSamplePhoto(): Promise<ScanPhoto> {
  const { localUri } = await Asset.fromModule(sampleImage).downloadAsync()
  if (!localUri) throw new Error('The sample JPEG is unavailable.')
  return { uri: localUri, source: 'sample' }
}

export function removeScanCacheFile(uri: string) {
  const cachePrefix = `${Paths.cache.uri.replace(/\/$/, '')}/`
  if (!uri.startsWith(cachePrefix)) return
  try {
    const file = new File(uri)
    if (file.exists) file.delete()
  } catch {
    // Android can evict cache files while Moneta is running.
  }
}

export async function prepareScanPhoto({ uri }: ScanPhoto) {
  const context = ImageManipulator.manipulate(uri, { maxWidth: MAX_SCAN_EDGE, maxHeight: MAX_SCAN_EDGE })
  try {
    const image = await context.renderAsync()
    try {
      // A fresh JPEG strips source metadata. Keep only the payload in memory after encoding.
      async function encode(compress: number) {
        const jpeg = await image.saveAsync({ format: SaveFormat.JPEG, compress, base64: true })
        try {
          return { base64: jpeg.base64 ?? '', width: jpeg.width, height: jpeg.height }
        } finally {
          removeScanCacheFile(jpeg.uri)
        }
      }
      let jpeg = await encode(0.8)
      if (jpegByteLength(jpeg.base64) > MAX_IMAGE_BYTES) jpeg = await encode(0.55)
      return scanRequest(jpeg.base64, jpeg.width, jpeg.height)
    } finally {
      image.release()
    }
  } finally {
    context.release()
  }
}
