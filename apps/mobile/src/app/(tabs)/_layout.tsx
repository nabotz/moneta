import { Tabs } from 'expo-router/js-tabs'

import { ShellUiFloatingTabs } from '@/features/shell/ui/shell-ui-floating-tabs'
import { useTheme } from '@/features/shell/data-access/use-theme'

export const unstable_settings = { anchor: 'explore' }

export default function TabsLayout() {
  const { backgroundColor } = useTheme()
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor },
      }}
      tabBar={(props) => <ShellUiFloatingTabs {...props} />}
    >
      <Tabs.Screen name="explore" options={{ title: 'Explore' }} />
      <Tabs.Screen name="scan" options={{ title: 'Scan' }} />
      <Tabs.Screen name="jar" options={{ title: 'Jar' }} />
    </Tabs>
  )
}
