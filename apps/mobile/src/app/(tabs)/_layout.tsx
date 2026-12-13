import { Tabs } from 'expo-router/js-tabs'

import { Easing } from 'react-native'
import { useSystemReduceMotion } from '@/features/shell/ui/shell-ui-motion'
import { ShellUiFloatingTabs } from '@/features/shell/ui/shell-ui-floating-tabs'

export const unstable_settings = { anchor: 'explore' }

export default function TabsLayout() {
  const reduced = useSystemReduceMotion()
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={({ navigation }) => ({
        headerShown: false,
        transitionSpec: reduced
          ? undefined
          : {
              animation: 'timing',
              config: { duration: navigation.isFocused() ? 190 : 145, easing: Easing.bezier(0.2, 0, 0, 1) },
            },
        sceneStyleInterpolator: ({ current }) => {
          const focused = navigation.isFocused()
          const dx = focused ? 12 : 10
          return {
            sceneStyle: {
              opacity: current.progress.interpolate({
                inputRange: [-1, 0, 1],
                outputRange: focused ? [0.2, 1, 0.2] : [0, 1, 0],
              }),
              transform: [
                { translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-dx, 0, dx] }) },
              ],
            },
          }
        },
      })}
      tabBar={(props) => <ShellUiFloatingTabs {...props} />}
    >
      <Tabs.Screen name="explore" options={{ title: 'Explore' }} />
      <Tabs.Screen name="scan" options={{ title: 'Scan' }} />
      <Tabs.Screen name="jar" options={{ title: 'Jar' }} />
    </Tabs>
  )
}
