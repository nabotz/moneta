import { atom } from 'nanostores'

type SaveMode = 'demo' | 'mainnet'

export const pendingWidgetSave = atom<SaveMode | null>(null)

export function widgetSaveLink(mode: SaveMode) {
  return `moneta://buy?source=widget&mode=${mode}`
}

export function deferWidgetSaveLink(path: string) {
  const mode = path === widgetSaveLink('demo') ? 'demo' : path === widgetSaveLink('mainnet') ? 'mainnet' : null
  if (!mode) return false
  pendingWidgetSave.set(mode)
  return true
}

export function takeWidgetSave() {
  const mode = pendingWidgetSave.get()
  pendingWidgetSave.set(null)
  return mode
}
