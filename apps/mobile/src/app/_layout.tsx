import '../global.css'

import { useFonts } from 'expo-font'
import { useRootNavigationState, useRouter } from 'expo-router'
import { Stack } from 'expo-router/stack'
import { useCallback } from 'react'

import { AppProviders } from '@/features/core/data-access/app-providers'
import { useJarReminderNavigation } from '@/features/jar/data-access/expo-jar-reminders'
import { setTheme } from '@/features/shell/data-access/use-theme'
import { appFontFamily } from '@/theme/typography'

setTheme('dark')

function JarReminderNavigation() {
  const router = useRouter()
  const open = useCallback((path: '/jar') => router.navigate(path), [router])

  useJarReminderNavigation(open)
  return null
}

export default function Layout() {
  const navigationState = useRootNavigationState()
  const [fontLoaded, fontError] = useFonts({
    [appFontFamily]: require('@/assets/fonts/Geist-Variable.ttf'),
  })

  if (!fontLoaded && !fontError) return null

  return (
    <AppProviders>
      {navigationState?.key && <JarReminderNavigation />}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="settings" />
      </Stack>
    </AppProviders>
  )
}
