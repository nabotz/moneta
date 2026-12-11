import * as SystemUI from 'expo-system-ui'
import { useEffect } from 'react'
import { Uniwind, useCSSVariable, useUniwind } from 'uniwind'

import { appFontFamily } from '@/theme/typography'

export type Theme = 'dark' | 'light' | 'system'
export type ThemeOption = { label: string; name: Theme }

const themes: ThemeOption[] = [
  { label: 'Dark', name: 'dark' },
  { label: 'Light', name: 'light' },
  { label: 'System', name: 'system' },
]

export interface UseThemeResult {
  activeTheme: Theme
  backgroundColor: string
  borderColor: string
  foregroundColor: string
  isLight: boolean
  mutedColor: string
  navigationHeaderOptions: {
    headerShadowVisible: false
    headerStyle: { backgroundColor: string }
    headerTitleAlign: 'left'
    headerTintColor: string
    headerTitleStyle: { color: string; fontFamily: string; fontWeight: '600' }
  }
  theme: 'dark' | 'light'
  themes: ThemeOption[]
  tintColor: string
}

export function setTheme(theme: Theme) {
  Uniwind.setTheme(theme)
}

export function useTheme(): UseThemeResult {
  const { hasAdaptiveThemes, theme } = useUniwind()
  const isLight = theme === 'light'
  const [backgroundColor, foregroundColor, mutedColor, borderColor] = useCSSVariable([
    '--background',
    '--foreground',
    '--muted',
    '--border',
  ]) as [string, string, string, string]

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(backgroundColor).catch(() => undefined)
  }, [backgroundColor])

  return {
    activeTheme: hasAdaptiveThemes ? 'system' : theme,
    backgroundColor,
    borderColor,
    foregroundColor,
    isLight,
    mutedColor,
    navigationHeaderOptions: {
      headerShadowVisible: false,
      headerStyle: { backgroundColor },
      headerTitleAlign: 'left',
      headerTintColor: foregroundColor,
      headerTitleStyle: { color: foregroundColor, fontFamily: appFontFamily, fontWeight: '600' },
    },
    theme,
    themes,
    tintColor: foregroundColor,
  }
}
