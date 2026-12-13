import { Tabs } from 'expo-router/js-tabs'

import { ShellUiFloatingTabs } from '@/features/shell/ui/shell-ui-floating-tabs'

export const unstable_settings = { anchor: 'explore' }

export default function TabsLayout() {
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <ShellUiFloatingTabs {...props} />}
    >
      <Tabs.Screen name="explore" options={{ title: 'Explore' }} />
      <Tabs.Screen name="scan" options={{ title: 'Scan' }} />
      <Tabs.Screen name="jar" options={{ title: 'Jar' }} />
    </Tabs>
  )
}
