import { MAX_IMAGE_BYTES } from '@moneta/shared'
import { catalogItems, responses, scanResult } from '@moneta/shared/fixtures'
import { describe, expect, it, vi } from 'vitest'

import { MonetaApiError } from '../../api/data-access/moneta-api'
import { parseBuyRoute } from '../../buy/util/buy-values'
import { jpegByteLength, scanImageInputUri, scanRequest, type ScanPhoto } from './scan-image'
import { parseJarBasket } from '../../jar/util/jar-plan'
import { scanAssetRoute, scanDemoRoute, scanJarRoute } from './scan-results'
import { createScanUpload } from './scan-upload'

vi.mock('../../api/data-access/install-id', () => ({ getInstallId: () => 'mock-install' }))

const sample: ScanPhoto = { uri: 'file:///sample.jpg', source: 'sample' }
const gallery: ScanPhoto = { uri: 'file:///gallery.png', source: 'gallery' }

function jpegPayload(bytes: number) {
  const data = Buffer.alloc(bytes)
  data.set([0xff, 0xd8, 0xff])
  return data.toString('base64')
}

function adapters(isSampleData = false) {
  return {
    isSampleData,
    prepare: vi.fn(async (_photo: ScanPhoto) => scanRequest(jpegPayload(5), 800, 600)),
    send: vi.fn(async (_input: ReturnType<typeof scanRequest>) => responses.scan),
    update: vi.fn(),
  }
}

describe('scan image input', () => {
  it('resolves the packaged Android sample drawable for the image manipulator', () => {
    const packagedSample: ScanPhoto = { source: 'sample', uri: 'assets_scan_phoneapple01' }

    expect(scanImageInputUri(packagedSample, 'app.moneta.own')).toBe(
      'android.resource://app.moneta.own/drawable/assets_scan_phoneapple01',
    )
  })

  it.each([
    sample,
    gallery,
    { source: 'sample', uri: 'http://localhost:8081/assets/sample.jpg' },
    { source: 'gallery', uri: 'content://media/picker/1' },
    { source: 'camera', uri: 'file:///capture.jpg' },
  ] satisfies ScanPhoto[])('keeps the $source URI $uri unchanged', (photo) => {
    expect(scanImageInputUri(photo, 'app.moneta.own')).toBe(photo.uri)
  })

  it('counts decoded bytes with or without base64 padding', () => {
    for (const bytes of [3, 4, 5, MAX_IMAGE_BYTES]) expect(jpegByteLength(jpegPayload(bytes))).toBe(bytes)
    expect(scanRequest(jpegPayload(MAX_IMAGE_BYTES), 1024, 768)).toMatchObject({ mimeType: 'image/jpeg' })
  })

  it('rejects invalid dimensions and non-JPEG, malformed or oversized input', () => {
    expect(() => scanRequest(jpegPayload(5), 768, 1025)).toThrow(/resized/)
    expect(() => scanRequest(jpegPayload(5), 0, 768)).toThrow(/resized/)
    expect(() => scanRequest('AAAA', 10, 10)).toThrow(/JPEG/)
    expect(() => scanRequest('/9j/ A==', 10, 10)).toThrow(/JPEG/)
    expect(() => scanRequest(jpegPayload(MAX_IMAGE_BYTES + 1), 1024, 768)).toThrow(/too large/)
  })
})

describe('scan uploads', () => {
  it('uses labeled fixture results only for the sample photo', async () => {
    const upload = createScanUpload()
    const io = adapters(true)
    await upload.run(gallery, io)
    expect(io.prepare).not.toHaveBeenCalled()
    expect(io.send).not.toHaveBeenCalled()
    await upload.run(sample, io)
    expect(io.send).toHaveBeenCalledOnce()
    expect(io.update).toHaveBeenLastCalledWith({ status: 'success', result: scanResult, isSampleData: true })
    expect(io.send.mock.calls[0][0].imageBase64).toBe('')
  })

  it.each([
    [new TypeError('Network request failed'), /internet connection/, true],
    [new MonetaApiError('upstream', true, 502), /could not finish/, true],
    [new MonetaApiError('limit', true, 429), /tomorrow/, false],
    [new MonetaApiError('large', false, 413), /too large/, false],
    [new MonetaApiError('invalid', false, 400), /different photo/, false],
  ])('reports a scan failure with the expected retry action', async (error, message, retryable) => {
    const upload = createScanUpload()
    const io = adapters()
    io.send.mockRejectedValueOnce(error)
    await upload.run(sample, io)
    expect(io.update).toHaveBeenLastCalledWith({ status: 'error', message: expect.stringMatching(message), retryable })
    if (retryable) {
      await upload.run(sample, io)
      expect(io.send).toHaveBeenCalledTimes(2)
      expect(io.update).toHaveBeenLastCalledWith({ status: 'success', result: scanResult, isSampleData: false })
    }
  })

  it('keeps preparation failures off the network', async () => {
    const io = adapters()
    io.prepare.mockRejectedValueOnce(new Error('decode'))
    await createScanUpload().run(gallery, io)
    expect(io.send).not.toHaveBeenCalled()
    expect(io.update).toHaveBeenLastCalledWith({
      status: 'error',
      message: expect.stringMatching(/could not read/),
      retryable: false,
    })
  })

  it('suppresses duplicate submissions and discards an older response after replacement', async () => {
    const upload = createScanUpload()
    const old = adapters()
    const response = Promise.withResolvers<typeof responses.scan>()
    old.send.mockReturnValueOnce(response.promise)
    const pending = upload.run(sample, old)
    await upload.run(sample, old)
    expect(old.send).toHaveBeenCalledOnce()

    upload.invalidate()
    const fresh = adapters()
    await upload.run(gallery, fresh)
    expect(fresh.prepare).toHaveBeenCalledWith(gallery)
    response.resolve(responses.scan)
    await pending
    expect(old.update.mock.calls).toEqual([[{ status: 'preparing' }], [{ status: 'uploading' }]])
    expect(fresh.update).toHaveBeenLastCalledWith({ status: 'success', result: scanResult, isSampleData: false })
  })

  it('skips sending a photo replaced during preparation', async () => {
    const upload = createScanUpload()
    const io = adapters()
    const pending = upload.run(sample, io)
    upload.invalidate()
    await pending
    expect(io.send).not.toHaveBeenCalled()
  })
})

describe('scan result routes', () => {
  it('opens the asset detail by matched or fallback catalog ID', () => {
    expect(scanAssetRoute(scanResult, 'apple')).toEqual({
      pathname: '/explore/[assetId]',
      params: { assetId: 'apple' },
    })
    expect(scanAssetRoute(scanResult, 'AAPL')).toBeUndefined()
    const noMatch = { ...scanResult, companies: [], fallback: { reason: 'Technology', assetIds: ['invesco-qqq-etf'] } }
    expect(scanAssetRoute(noMatch, 'invesco-qqq-etf')?.params.assetId).toBe('invesco-qqq-etf')
    expect(scanDemoRoute(noMatch, 'demo', 'invesco-qqq-etf')).toBeUndefined()
  })

  it('passes only unique eligible matches to the existing Jar draft route', () => {
    const [apple, broadcom, micron] = scanResult.companies
    const result = {
      ...scanResult,
      companies: [{ ...apple, confidence: 0.65 }, micron, broadcom, apple],
    }
    const route = scanJarRoute(result, catalogItems)
    expect(route?.pathname).toBe('/jar')
    expect(parseJarBasket(route!.params.targets, new Set(catalogItems.map(({ id }) => id)))).toEqual({
      ok: true,
      value: [
        { assetId: 'apple', weightBps: 3334 },
        { assetId: 'broadcom', weightBps: 3333 },
        { assetId: 'micron-technology', weightBps: 3333 },
      ],
    })
  })

  it('omits weak matches and assets without a buyable scan quote or catalog listing', () => {
    const [apple, broadcom, micron] = scanResult.companies
    const result = {
      ...scanResult,
      companies: [
        { ...apple, confidence: 0.5 },
        { ...broadcom, confidence: 0.49 },
        { ...micron, quote: null },
        { ...micron, quote: { ...micron.quote!, buyable: false, liquidityUsd: 1 } },
        { ...apple, assetId: 'walmart' },
      ],
    }
    expect(scanJarRoute(result, catalogItems)).toEqual({
      pathname: '/jar',
      params: { targets: JSON.stringify([{ assetId: 'apple', weightBps: 10000 }]) },
    })
    expect(scanJarRoute(result, [])).toBeUndefined()
    expect(scanJarRoute({ ...result, companies: result.companies.slice(1) }, catalogItems)).toBeUndefined()
    expect(
      scanJarRoute(
        { ...result, companies: [], fallback: { reason: 'Technology', assetIds: ['invesco-qqq-etf'] } },
        catalogItems,
      ),
    ).toBeUndefined()
  })

  it('opens T6 with 500 cents for eligible Demo matches only', () => {
    const route = scanDemoRoute(scanResult, 'demo', 'apple')
    expect(route?.pathname).toBe('/buy')
    expect(route && parseBuyRoute(route.params)).toMatchObject({ assetId: 'apple', cents: 500 })
    expect(scanDemoRoute(scanResult, 'mainnet', 'apple')).toBeUndefined()
    const unpriced = { ...scanResult, companies: [{ ...scanResult.companies[0], quote: null }] }
    expect(scanDemoRoute(unpriced, 'demo', 'apple')).toBeUndefined()
  })
})
