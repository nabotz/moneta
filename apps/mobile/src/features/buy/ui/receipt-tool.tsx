import { Pressable } from 'react-native'
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg'
import { useTheme } from '@/features/shell/data-access/use-theme'

const paths = {
  Back: 'M20 12H4m7-7-7 7 7 7',
  Close: 'M6 6l12 12M6 18 18 6',
  'Share receipt':
    'M8 11l8-5M8 13l8 5M8 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M21 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M21 19a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
}
export function ReceiptTool({ label, onPress }: { label: keyof typeof paths; onPress: () => void }) {
  const { isLight, foregroundColor } = useTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      className="h-11 w-11 items-center justify-center active:opacity-60"
      onPress={onPress}
    >
      <Svg width={36} height={36} viewBox="0 0 36 36">
        <Defs>
          <LinearGradient id="lighting" x1="0%" y1="0%" x2="84%" y2="65%">
            <Stop offset="0%" stopColor={isLight ? '#f4f4f5' : '#252629'} />
            <Stop offset="100%" stopColor={isLight ? '#e9e9ec' : '#191a1c'} />
          </LinearGradient>
        </Defs>
        <Circle cx={18} cy={18} r={18} fill="url(#lighting)" />
        <Path
          d={paths[label]}
          transform="translate(8.5 8.5) scale(0.792)"
          fill="none"
          stroke={foregroundColor}
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  )
}
