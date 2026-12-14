export type MarkOrigin = { id: string; x: number; y: number; size: number; time: number }
export type ArrivalState = { started: boolean }
export type WindowMeasurement = (x: number, y: number, width: number) => void

function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0
}

export function isValidMarkOrigin(value: MarkOrigin): boolean {
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    isPositiveFinite(value.x) &&
    isPositiveFinite(value.y) &&
    isPositiveFinite(value.size) &&
    isPositiveFinite(value.time)
  )
}

export function attemptMarkArrival({
  state,
  arrivalId,
  readOrigin,
  consumeOrigin,
  isMounted,
  reduceMotion,
  measure,
  now,
  animate,
}: {
  state: ArrivalState
  arrivalId?: string
  readOrigin: () => MarkOrigin | undefined
  consumeOrigin: () => void
  isMounted: () => boolean
  reduceMotion: boolean
  measure: (callback: WindowMeasurement) => void
  now: number
  animate: (offset: { x: number; y: number; scale: number }) => void
}): void {
  if (state.started) return
  state.started = true
  if (!arrivalId || reduceMotion) return

  let from: MarkOrigin | undefined
  try {
    from = readOrigin()
  } catch {
    return
  }
  if (!from) return

  // Copy the primitive values before handing control to the native async callback.
  const id = from.id
  const originX = from.x
  const originY = from.y
  const originSize = from.size
  const originTime = from.time
  if (id !== arrivalId) return
  try {
    consumeOrigin()
  } catch {
    return
  }
  if (
    !isPositiveFinite(originX) ||
    !isPositiveFinite(originY) ||
    !isPositiveFinite(originSize) ||
    !isPositiveFinite(originTime) ||
    !isPositiveFinite(now) ||
    now - originTime > 1500 ||
    now < originTime ||
    !isMounted()
  ) {
    return
  }

  try {
    measure((x, y, width) => {
      try {
        if (
          !isMounted() ||
          !isPositiveFinite(x) ||
          !isPositiveFinite(y) ||
          !isPositiveFinite(width) ||
          !isPositiveFinite(originSize)
        ) {
          return
        }
        const center = (originSize - width) / 2
        const scale = originSize / width
        if (!Number.isFinite(center) || !isPositiveFinite(scale)) return
        animate({ x: originX - x + center, y: originY - y + center, scale })
      } catch {
        // Native measure callbacks must not let exceptions reach the UI runtime.
      }
    })
  } catch {
    // A detached native view can throw before invoking its callback.
  }
}

export function rememberMarkOrigin({ id, x, y, size, time }: MarkOrigin): MarkOrigin | undefined {
  const candidate = { id, x, y, size, time }
  return isValidMarkOrigin(candidate) ? candidate : undefined
}
