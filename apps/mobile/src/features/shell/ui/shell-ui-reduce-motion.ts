export type ReduceMotionSource = {
  isReduceMotionEnabled(): Promise<boolean>
  addEventListener(event: 'reduceMotionChanged', listener: (enabled: boolean) => void): { remove(): void }
}

export function observeSystemReduceMotion(source: ReduceMotionSource, onChange: (enabled: boolean) => void) {
  let active = true
  const subscription = source.addEventListener('reduceMotionChanged', (enabled) => {
    if (active) onChange(enabled)
  })
  void source.isReduceMotionEnabled().then(
    (enabled) => {
      if (active) onChange(enabled)
    },
    () => {},
  )
  return () => {
    active = false
    subscription.remove()
  }
}
