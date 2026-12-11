/**
 * Company picker rules for the Jar target editor.
 *
 * The picker lists every buyable catalog asset that is not already in the mix.
 * It offers the whole set: a fixed cap silently dropped the last tradable
 * assets, so a judge could not add them at all. The list is bounded by the
 * window instead, and the editor scrolls inside that bound, because the
 * dropdown is positioned by its measured height and cannot scroll itself.
 *
 * Kept free of React Native imports so the rules can be unit tested directly.
 */

import type { JarUiAssetOption, JarUiTarget } from './jar-ui-types'

/** Share of the window the dropdown may cover before it scrolls. */
const PICKER_HEIGHT_RATIO = 0.5
/** Smallest usable list, still about three rows tall. */
const PICKER_MIN_HEIGHT = 200
/** Largest list, so a tall phone keeps the trigger and the page in view. */
const PICKER_MAX_HEIGHT = 420

/** Every asset the picker can offer, in catalog order. */
export function availablePickerOptions(
  catalog: readonly JarUiAssetOption[],
  targets: readonly JarUiTarget[],
): JarUiAssetOption[] {
  const selected = new Set(targets.map((target) => target.assetId))
  return catalog.filter((item) => item.buyable && !selected.has(item.assetId))
}

/**
 * Height bound for the scrolling list, in dp. Without a bound the dropdown
 * grows past the window and its later rows can never be reached.
 */
export function pickerListMaxHeight(windowHeight: number): number {
  if (!Number.isFinite(windowHeight) || windowHeight <= 0) return PICKER_MIN_HEIGHT
  const share = windowHeight * PICKER_HEIGHT_RATIO
  return Math.round(Math.min(PICKER_MAX_HEIGHT, Math.max(PICKER_MIN_HEIGHT, share)))
}
