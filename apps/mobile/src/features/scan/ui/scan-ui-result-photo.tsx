import { Image, StyleSheet, View } from 'react-native'

import { tagSlotFor } from './scan-ui-result-model'
import { tagTickerDelays } from './scan-ui-result-motion'
import { ScanUiResultTag } from './scan-ui-result-tag'

export type ScanUiResultPhotoTag = { assetId: string; symbol: string; name: string }

/** The photo uses the sample JPEG ratio and leaves room for the first company action. */
const FRAME = StyleSheet.create({ frame: { aspectRatio: 4 / 3, width: '100%', borderRadius: 17 } })

/**
 * The user's photo with one ticker tag per matched company.
 *
 * The photo is the interface here, so it takes the top of the screen and every tag sits inside it.
 * Tags occupy fixed slots in company order, because contract v1 returns no object coordinates: the
 * ticker names a company behind the photo, it never points at a detected object.
 *
 * `isResolved` is the reduce-motion read settling; until then the tags are not drawn, so the ticker
 * can never start for a user who asked the platform to remove animations.
 */
export function ScanUiResultPhoto({
  isResolved,
  photoUri,
  reduceMotion,
  tags,
}: {
  isResolved: boolean
  photoUri?: string
  reduceMotion: boolean
  tags: ScanUiResultPhotoTag[]
}) {
  const delays = tagTickerDelays(tags.length, reduceMotion)

  return (
    <View className="overflow-hidden bg-default" style={FRAME.frame} testID="scan-result-photo">
      {photoUri ? (
        <Image
          accessibilityIgnoresInvertColors
          accessibilityLabel="The photo you scanned"
          accessible
          resizeMode="cover"
          source={{ uri: photoUri }}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <View accessible accessibilityLabel="No photo to show" className="flex-1 items-center justify-center">
          <View accessible={false} className="size-10 rounded-full bg-border" />
        </View>
      )}

      {/* `pointerEvents: none` keeps the rows tappable; the rows are the accessible listing. */}
      {isResolved ? (
        <View accessible={false} className="absolute inset-0" pointerEvents="none" testID="scan-result-tags">
          {tags.map((tag, index) => (
            <ScanUiResultTag
              key={tag.assetId}
              delay={delays[index] ?? 0}
              index={index}
              label={`${tag.symbol}, ${tag.name}`}
              reduceMotion={reduceMotion}
              style={tagSlotFor(index)}
              ticker={tag.symbol}
            />
          ))}
        </View>
      ) : null}
    </View>
  )
}
