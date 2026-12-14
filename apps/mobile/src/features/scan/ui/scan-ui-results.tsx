import type { ScanResult } from '@moneta/shared'
import type { ReactNode } from 'react'
import { ScrollView, Text, useWindowDimensions, View } from 'react-native'
import { ScanPhotoHeader } from './scan-photo-header'

import { Attribution } from '@/features/api/ui/attribution'
import { ShellUiAction } from '@/features/shell/ui/shell-ui-action'
import { typography } from '@/theme/typography'

import { ScanUiResultFallback } from './scan-ui-result-fallback'
import { scanResultsView } from './scan-ui-result-model'
import { ScanUiResultPhoto } from './scan-ui-result-photo'
import { ScanUiResultRow } from './scan-ui-result-row'
import { useReduceMotion } from './scan-ui-result-use-reduce-motion'

export type ScanUiResultsProps = {
  /** Local uri of the photo the user scanned. Omitted when the integration has none. */
  photoUri?: string
  photoCredit?: ReactNode
  /** Contract v1 `ScanResult`, the `data` half of the `/scan` envelope. */
  result: ScanResult
  /**
   * True when the result came from bundled fixtures, so the screen calls the prices sample data.
   * The integration owns this flag because only it knows whether `/scan` really answered.
   */
  isSampleData?: boolean
  /** Opens the asset detail by catalog id (T8). */
  onOpenAsset: (assetId: string) => void
  /** Opens the $5 Demo buy review (T6 `/buy` with `assetId` and `amountCents: '500'`). */
  onBuyDemo?: (assetId: string) => void
  /** Opens the suggested mix for review in Jar when there are eligible matches. */
  onOpenJarDraft?: () => void
  /** Returns to the camera, gallery and sample choices. */
  onScanAgain: () => void
  /** Catalog names for the ids in a theme fallback, when the integration already has the catalog. */
  onSearch: () => void
  logos?: Record<string, string | undefined>
  catalogNames?: Record<string, string>
}

/**
 * T5 results lane: the user's photo with its ticker tags, then plain company rows.
 *
 * Every action is a callback, so this file owns no navigation, no request and no store: the
 * integration decides what "open asset", "review demo buy" and "scan again" mean. Nothing here calls
 * the network either; the screen renders exactly the `ScanResult` it was handed.
 */
export function ScanUiResults({
  catalogNames,
  onSearch,
  logos,
  isSampleData,
  onBuyDemo,
  onOpenAsset,
  onOpenJarDraft,
  onScanAgain,
  photoCredit,
  photoUri,
  result,
}: ScanUiResultsProps) {
  const { isResolved, reduceMotion } = useReduceMotion()

  const { width, fontScale, height } = useWindowDimensions()
  const view = scanResultsView(result, { isSampleData })
  const demoTarget = onBuyDemo && view.rows.find((row) => row.canReviewDemo)
  const inline = height / fontScale < 450 || width / fontScale < 200
  const actions = (
    <View className="pb-2">
      <View className="self-center">
        <Attribution />
      </View>
      {demoTarget && (
        <ShellUiAction
          gold
          label={`Review $5 Demo buy of ${demoTarget.name}`}
          onPress={() => onBuyDemo?.(demoTarget.assetId)}
          testID={`scan-demo-${demoTarget.assetId}`}
        />
      )}
      {onOpenJarDraft && (
        <ShellUiAction
          primary={!demoTarget}
          label="Open a Jar draft"
          onPress={onOpenJarDraft}
          testID="scan-jar-draft"
        />
      )}
      {view.isFallback && (
        <>
          <ShellUiAction label="Take another photo" onPress={onScanAgain} />
          <ShellUiAction label="Search companies" onPress={onSearch} primary={false} />
        </>
      )}
    </View>
  )
  return (
    <View className="flex-1 bg-background px-5" testID="scan-ui-results">
      <ScrollView contentContainerClassName="pb-2">
        <ScanPhotoHeader title={view.isFallback ? 'Scan' : 'Behind this photo'} retake={onScanAgain} />
        <ScanUiResultPhoto isResolved={isResolved} photoUri={photoUri} reduceMotion={reduceMotion} tags={view.tags} />
        {!view.isFallback && (
          <Text className="py-2.5 text-moneta-secondary" style={typography.label}>
            {isSampleData ? view.headline.replace('behind this photo', 'from the saved sample') : view.headline}
          </Text>
        )}
        {view.isFallback ? (
          <ScanUiResultFallback
            assetIds={view.fallbackAssetIds}
            names={catalogNames}
            onOpenAsset={onOpenAsset}
            reason={view.fallbackReason ?? 'No specific company matched the catalog.'}
          />
        ) : (
          view.rows.map((row) => (
            <ScanUiResultRow
              key={row.assetId}
              row={row}
              logoPath={logos?.[row.assetId]}
              onOpenAsset={onOpenAsset}
              onBuyDemo={onBuyDemo}
            />
          ))
        )}
        {photoCredit}
        <Text className="text-moneta-secondary" style={typography.caption}>
          Not financial advice.
        </Text>
        {inline && actions}
      </ScrollView>
      {!inline && actions}
    </View>
  )
}
