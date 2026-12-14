import { Pressable, Text, View } from 'react-native'
import Animated from 'react-native-reanimated'
import Svg, { Path } from 'react-native-svg'
import { useCSSVariable } from 'uniwind'

import { typography } from '@/theme/typography'
import { usePressScale } from './shell-ui-action'
import { ShellUiLighting } from './shell-ui-lighting'

// The 24-unit paths from the Balance study.
const paths = {
  back: 'M20 12H4m7-7-7 7 7 7',
  next: 'm9 6 6 6-6 6',
  close: 'M6 6l12 12M6 18 18 6',
  plus: 'M5 12h14M12 5v14',
  check: 'm4 12 5 5L20 6',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  settings:
    'M10 2h4l.6 2.6 2 .9 2.4-1.1 2.2 3.7-2 1.8v4.2l2 1.8-2.2 3.7-2.4-1.1-2 .9L14 22h-4l-.6-2.6-2-.9L5 19.6l-2.2-3.7 2-1.8V9.9l-2-1.8L5 4.4l2.4 1.1 2-.9L10 2ZM15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0',
  wallet: 'M20 8V6H5a2 2 0 0 1 0-4h12v4M3 4v15q0 2 2 2h15v-5m1-5h-5a2 2 0 0 0 0 5h5z',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  view: 'M2 12Q12 -2 22 12Q12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  conceal: 'M3 3l18 18M10 5.8q6-1.3 12 6.2l-3 3.5M5 8l-3 4q7 9 14 5',
  rising: 'M12 21V3M5 10l7-7 7 7',
  falling: 'M12 3v18m-7-7 7 7 7-7',
  downward: 'M6 9l6 6 6-6',
  share:
    'M8 11l8-5M8 13l8 5M8 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M21 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M21 19a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
}
type Icon = keyof typeof paths
export function ShellUiIcon({ name, size = 19, color }: { name: Icon; size?: number; color?: string }) {
  const foreground = useCSSVariable('--foreground') as string
  return (
    <Svg accessible={false} width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={paths[name]}
        stroke={color ?? foreground}
        strokeWidth={name === 'plus' ? 1.5 : 1.85}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  )
}

export function ShellUiIconButton({
  name,
  label,
  onPress,
  variant = 'tool',
}: {
  name: Icon
  label: string
  onPress(): void
  variant?: 'tool' | 'plain' | 'filled'
}) {
  const motion = usePressScale(0.92)
  const [background, secondary] = useCSSVariable(['--background', '--moneta-secondary']) as string[]
  const filled = variant === 'filled'
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onPressIn={motion.pressIn}
      onPressOut={motion.pressOut}
      className="size-11 items-center justify-center rounded-full active:bg-moneta-elevated"
    >
      <Animated.View
        style={motion.style}
        className={
          filled
            ? 'size-11 items-center justify-center overflow-hidden rounded-full bg-foreground'
            : 'size-10 items-center justify-center overflow-hidden rounded-full'
        }
      >
        {variant === 'tool' ? <ShellUiLighting /> : null}
        <ShellUiIcon
          name={name}
          size={filled ? 24 : 19}
          color={filled ? background : variant === 'plain' ? secondary : undefined}
        />
      </Animated.View>
    </Pressable>
  )
}

export function ShellUiBar({ title, onBack }: { title: string; onBack(): void }) {
  return (
    <View className="flex-row items-center px-4" style={{ minHeight: 58 }}>
      <ShellUiIconButton name="back" label="Back" onPress={onBack} />
      <Text accessibilityRole="header" className="flex-1 text-center text-foreground" style={typography.bar}>
        {title}
      </Text>
      <View className="w-11" />
    </View>
  )
}

export function ShellUiSection({
  title,
  action,
  onPress,
  dropdown = false,
}: {
  title: string
  action?: string
  onPress?: () => void
  dropdown?: boolean
}) {
  const color = useCSSVariable('--moneta-link') as string
  return (
    <View className="min-h-11 flex-row flex-wrap items-center justify-between gap-x-2">
      <Text accessibilityRole="header" className="text-foreground" style={typography.section}>
        {title}
      </Text>
      {action && onPress ? (
        <Pressable
          accessibilityRole="button"
          className="min-h-11 flex-row items-center gap-1 rounded-xl active:bg-moneta-panel"
          onPress={onPress}
        >
          <Text style={[typography.label, { color }]}>{action}</Text>
          <ShellUiIcon name={dropdown ? 'downward' : 'next'} size={15} color={color} />
        </Pressable>
      ) : null}
    </View>
  )
}
