import { PulseAssetId, type JarPulseMode } from '@moneta/shared'

export function parsePriceAlertBuy(
  { source, mode, assetId, amountCents, jarOccurrenceId }: Record<string, string | string[] | undefined>,
  activeMode: JarPulseMode | undefined,
) {
  const asset = PulseAssetId.safeParse(assetId)
  if (
    source !== 'price-alert' ||
    !activeMode ||
    mode !== activeMode ||
    !asset.success ||
    amountCents !== '500' ||
    jarOccurrenceId !== undefined
  ) {
    return null
  }
  return { assetId: asset.data, cents: 500, jarOccurrenceId: undefined }
}
