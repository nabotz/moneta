import { deferWidgetSaveLink } from '../features/jar-pulse/data-access/widget-save-link'

export function redirectSystemPath({ initial, path }: { initial: boolean; path: string }) {
  // Android can deliver the widget intent while Expo Router recreates the active navigator.
  return !initial && deferWidgetSaveLink(path) ? null : path
}
