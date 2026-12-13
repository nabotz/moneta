import type { ScanResult } from '@moneta/shared'
import type { ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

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
  const { bottom } = useSafeAreaInsets()
  const sample = isSampleData ?? false
  const view = scanResultsView(result, { isSampleData: sample })
  const demoTarget = onBuyDemo && view.rows.find((row) => row.canReviewDemo)

  return (
    <View className="flex-1 bg-background" testID="scan-ui-results">
      <ScrollView contentContainerClassName="gap-3 px-4 pb-6 pt-3" contentInsetAdjustmentBehavior="automatic">
        <ScanUiResultPhoto isResolved={isResolved} photoUri={photoUri} reduceMotion={reduceMotion} tags={view.tags} />

        <View className="gap-1">
          <Text accessibilityRole="header" className="text-foreground" style={typography.title}>
            {view.headline}
          </Text>
          {sample ? (
            <Text className="text-muted" style={typography.caption}>
              Sample result, built from bundled example data
            </Text>
          ) : null}
          <Attribution />
        </View>

        {view.isFallback ? (
          <ScanUiResultFallback
            assetIds={view.fallbackAssetIds}
            names={catalogNames}
            onOpenAsset={onOpenAsset}
            reason={view.fallbackReason ?? 'No specific company matched the catalog.'}
          />
        ) : (
          <View>
            {view.rows.map((row) => (
              <ScanUiResultRow key={row.assetId} onBuyDemo={onBuyDemo} onOpenAsset={onOpenAsset} row={row} />
            ))}
          </View>
        )}

        <View className="gap-1">
          {photoCredit}
          <Text className="text-muted" style={typography.caption}>
            Not financial advice.
          </Text>
          {demoTarget || onOpenJarDraft ? (
            <ShellUiAction label="Scan another photo" onPress={onScanAgain} primary={false} />
          ) : null}
        </View>
      </ScrollView>

      <View className="gap-1 border-t border-border bg-background px-4 py-3" style={{ paddingBottom: bottom + 12 }}>
        {demoTarget && onOpenJarDraft ? (
          <ShellUiAction label="Open a Jar draft" onPress={onOpenJarDraft} primary={false} testID="scan-jar-draft" />
        ) : null}
        <ShellUiAction
          label={
            demoTarget
              ? `Review $5 demo buy of ${demoTarget.name}`
              : onOpenJarDraft
                ? 'Open a Jar draft'
                : 'Scan another photo'
          }
          gold={Boolean(demoTarget)}
          onPress={demoTarget ? () => onBuyDemo?.(demoTarget.assetId) : (onOpenJarDraft ?? onScanAgain)}
          testID={demoTarget ? `scan-demo-${demoTarget.assetId}` : onOpenJarDraft ? 'scan-jar-draft' : undefined}
        />
      </View>
    </View>
  )
}
