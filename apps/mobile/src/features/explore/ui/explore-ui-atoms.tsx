import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { Button } from 'heroui-native/button'
import type { PropsWithChildren, ReactNode } from 'react'
import { Keyboard, Pressable, Text, View } from 'react-native'

import { useTheme } from '@/features/shell/data-access/use-theme'
import { typography } from '@/theme/typography'

/**
 * A single-line price change: the number carries the color, the words stay ink. One variant for
 * quotes, one for fund weights, so Explore never invents a third way to say "up".
 */
export function ExploreUiChange({ change, caption }: { change: number | null | undefined; caption: string }) {
  if (change === null || change === undefined || !Number.isFinite(change)) {
    return (
      <Text className="text-muted" style={typography.caption}>
        Change unavailable
      </Text>
    )
  }

  if (change === 0) {
    return (
      <Text className="text-muted" style={typography.caption}>
        No change {caption}
      </Text>
    )
  }

  const gain = change > 0
  const magnitude = Math.abs(change)
  const amount = magnitude < 0.01 ? 'less than 0.01%' : `${magnitude.toFixed(2)}%`

  return (
    <Text className="text-muted" style={typography.caption}>
      {gain ? 'Up ' : 'Down '}
      <Text className={gain ? 'text-moneta-up' : 'text-moneta-down'} style={typography.amount}>
        {amount}
      </Text>
      {` ${caption}`}
    </Text>
  )
}

/** A 4 px track with a gold fill: fund weights, sector splits and the basket mix. */
export function ExploreUiWeightBar({ fraction, label }: { fraction: number; label: string }) {
  const width = Math.max(0, Math.min(1, Number.isFinite(fraction) ? fraction : 0)) * 100
  return (
    <View
      accessibilityLabel={label}
      accessibilityRole="progressbar"
      accessibilityValue={{ max: 100, min: 0, now: Math.round(width) }}
      className="h-1 overflow-hidden rounded-xs bg-default"
    >
      <View className="h-1 rounded-xs bg-moneta-gold" style={{ width: `${width}%` }} />
    </View>
  )
}

// Match the inner padding so the first label stays aligned with the section.
const TAB_TARGET_PADDING = 12

export function ExploreUiUnderlineTabs<T extends string>({
  active,
  onChange,
  options,
}: {
  active: T
  onChange: (value: T) => void
  options: readonly { id: T; label: string }[]
}) {
  return (
    <View className="border-b border-border">
      <View accessibilityRole="tablist" className="flex-row" style={{ marginLeft: -TAB_TARGET_PADDING }}>
        {options.map((option) => {
          const isActive = option.id === active
          return (
            <Pressable
              key={option.id}
              accessibilityLabel={option.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              className="min-h-12 justify-center px-3"
              onPress={() => {
                if (!isActive) onChange(option.id)
                Keyboard.dismiss()
              }}
            >
              <Text className={isActive ? 'text-foreground' : 'text-muted'} style={typography.label}>
                {option.label}
              </Text>
              <View className={isActive ? 'mt-1 h-0.5 rounded-xs bg-foreground' : 'mt-1 h-0.5'} />
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

/**
 * A plain statement block: a label, then one sentence. Used for state messages on every screen.
 *
 * Children that are words (including a sentence with an interpolated value, which React hands us as an
 * array of parts) are wrapped in `Text`, because React Native refuses to render a bare string inside a
 * `View`. Callers that pass their own blocks keep full control.
 */
export function ExploreUiNotice({
  action,
  children,
  title,
  tone = 'plain',
}: PropsWithChildren<{ action?: ReactNode; title: string; tone?: 'plain' | 'warning' }>) {
  const { tintColor } = useTheme()
  return (
    <View className="gap-2 py-3">
      <View className="flex-row items-center gap-2">
        {tone === 'warning' ? <MaterialIcons color={tintColor} name="warning" size={20} /> : null}
        <Text className="flex-1 text-foreground" style={typography.strong}>
          {title}
        </Text>
      </View>
      {isTextOnly(children) ? (
        <Text className="text-muted" style={typography.body}>
          {children}
        </Text>
      ) : (
        children
      )}
      {action}
    </View>
  )
}

function isTextOnly(children: ReactNode): boolean {
  if (typeof children === 'string' || typeof children === 'number') return true
  if (Array.isArray(children)) return children.every(isTextOnly)
  return false
}

/** A key/value fact line, tabular so two rows of numbers line up under each other. */
export function ExploreUiFact({ label, tabular = false, value }: { label: string; tabular?: boolean; value: string }) {
  return (
    <View className="flex-row flex-wrap items-baseline justify-between gap-x-4">
      <Text className="text-muted" style={typography.caption}>
        {label}
      </Text>
      <Text className="text-foreground" style={[typography.body, tabular ? typography.amount : null]}>
        {value}
      </Text>
    </View>
  )
}

/** The footer action lives in a hairline-topped band, per the v2 layout rules. */
export function ExploreUiFooterButton({
  children,
  isDisabled,
  onPress,
}: PropsWithChildren<{ isDisabled?: boolean; onPress: () => void }>) {
  return (
    <View className="border-t border-border bg-background px-4 py-3">
      <Button className="min-h-12 rounded-xl" isDisabled={isDisabled} onPress={onPress} size="lg">
        {children}
      </Button>
    </View>
  )
}
