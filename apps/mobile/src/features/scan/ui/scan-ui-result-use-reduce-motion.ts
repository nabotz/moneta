import { useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'

type ReduceMotionState = {
  /** False until the platform has answered, so the tag ticker never starts on a guess. */
  isResolved: boolean
  /** True when the photo tags must stay still. */
  reduceMotion: boolean
}

/**
 * The Android "Remove animations" setting, read once on mount and watched while the screen is up so
 * a user who turns it on mid-scan never sees the ticker.
 *
 * Until the platform answers, the tags are not drawn at all: starting them visible and then fading
 * them in from nothing would flash, and starting the ticker before the answer could animate for a
 * user who asked for no motion. A failed read is treated as "no motion".
 */
export function useReduceMotion(): ReduceMotionState {
  const [state, setState] = useState<ReduceMotionState>({ isResolved: false, reduceMotion: true })

  useEffect(() => {
    let isMounted = true

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (isMounted) setState({ isResolved: true, reduceMotion: Boolean(enabled) })
      })
      .catch(() => {
        if (isMounted) setState({ isResolved: true, reduceMotion: true })
      })

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      setState({ isResolved: true, reduceMotion: Boolean(enabled) })
    })

    return () => {
      isMounted = false
      subscription.remove()
    }
  }, [])

  return state
}
