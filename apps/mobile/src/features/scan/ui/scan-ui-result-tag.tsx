import { ShellUiPinTag } from '@/features/shell/ui/shell-ui-pin-tag'
import { TAG_TICKER_DURATION_MS, shouldAnimateTags } from './scan-ui-result-motion'

/** Scan matches have fixed display slots on the photo. The API supplies no object coordinates. */
export function ScanUiResultTag({
  delay,
  index,
  label,
  reduceMotion,
  style,
  ticker,
}: {
  delay: number
  index: number
  /** Spoken form of the tag: `AAPL, Apple`. */
  label: string
  reduceMotion: boolean
  style: { left: `${number}%`; top: `${number}%` }
  /** The three or four letters shown on the tag. */
  ticker: string
}) {
  return (
    <ShellUiPinTag
      animate={shouldAnimateTags(reduceMotion)}
      delay={delay}
      duration={TAG_TICKER_DURATION_MS}
      label={label}
      style={[{ position: 'absolute' }, style]}
      testID={`scan-tag-${index}`}
      text={ticker}
    />
  )
}
