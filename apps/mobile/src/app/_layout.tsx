import '../global.css'

import { useRootNavigationState, useRouter } from 'expo-router'
import { Stack } from 'expo-router/stack'
import { useCallback } from 'react'

import { AppProviders } from '@/features/core/data-access/app-providers'
import { useJarReminderNavigation } from '@/features/jar/data-access/expo-jar-reminders'

function JarReminderNavigation() {
  const router = useRouter()
  const open = useCallback((path: '/jar') => router.navigate(path), [router])

  useJarReminderNavigation(open)
  return null
}

export default function Layout() {
  const navigationState = useRootNavigationState()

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
