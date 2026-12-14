import '../global.css'

import { useStore } from '@nanostores/react'
import { useFonts } from 'expo-font'
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
  useNavigationContainerRef,
  useRootNavigationState,
  useRouter,
} from 'expo-router'
import { Stack } from 'expo-router/stack'
import { useCallback, useEffect } from 'react'
import { AppState } from 'react-native'

import { AppProviders } from '@/features/core/data-access/app-providers'
import {
  useJarReminderNavigation,
  type JarNotificationDestination,
} from '@/features/jar/data-access/expo-jar-reminders'
import { pendingWidgetSave, takeWidgetSave } from '@/features/jar-pulse/data-access/widget-save-link'
import { JarPulseController } from '@/features/jar-pulse/ui/jar-pulse-controller'
import { setTheme, useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiScreen } from '@/features/shell/ui/shell-ui-motion'
import { appFontFamily } from '@/theme/typography'

setTheme('dark')

function JarReminderNavigation() {
  const router = useRouter()
  const open = useCallback((path: JarNotificationDestination) => router.navigate(path), [router])

  useJarReminderNavigation(open)
  return null
}

function WidgetSaveNavigation() {
  const mode = useStore(pendingWidgetSave)
  const navigation = useNavigationContainerRef()
  const router = useRouter()

  useEffect(() => {
    if (!mode) return

    let frame: number | undefined
    function openWhenReady() {
      if (frame !== undefined) cancelAnimationFrame(frame)
      const activeNavigator = navigation.current
      if (AppState.currentState !== 'active' || !activeNavigator?.isReady()) return

      frame = requestAnimationFrame(() => {
        if (
          AppState.currentState !== 'active' ||
          navigation.current !== activeNavigator ||
          !activeNavigator.isReady()
        ) {
          return
        }

        const requestedMode = takeWidgetSave()
        if (requestedMode) {
          router.navigate({ pathname: '/buy', params: { source: 'widget', mode: requestedMode } })
        }
      })
    }

    const appState = AppState.addEventListener('change', openWhenReady)
    const unsubscribe = navigation.addListener('state', openWhenReady)
    openWhenReady()
    return () => {
      appState.remove()
      unsubscribe()
      if (frame !== undefined) cancelAnimationFrame(frame)
    }
  }, [mode, navigation, router])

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
      <NavigationShell navigationStateReady={Boolean(navigationState?.key)} />
    </AppProviders>
  )
}

function NavigationShell({ navigationStateReady }: { navigationStateReady: boolean }) {
  const { backgroundColor, theme } = useTheme()
  const navigationTheme = {
    ...(theme === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(theme === 'dark' ? DarkTheme : DefaultTheme).colors,
      background: backgroundColor,
      card: backgroundColor,
    },
  }

  return (
    <ThemeProvider value={navigationTheme}>
      <JarPulseController>
        {navigationStateReady && (
          <>
            <JarReminderNavigation />
            <WidgetSaveNavigation />
          </>
        )}
        <Stack
          screenLayout={({ children }) => <ShellUiScreen>{children}</ShellUiScreen>}
          screenOptions={{ headerShown: false, animation: 'none', contentStyle: { backgroundColor } }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="settings" />
        </Stack>
      </JarPulseController>
    </ThemeProvider>
  )
}
