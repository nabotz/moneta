import Ionicons from '@expo/vector-icons/Ionicons'
import { Link } from 'expo-router'
import { Tabs } from 'expo-router/js-tabs'
import { Pressable } from 'react-native'

import { useTheme } from '@/features/shell/data-access/use-theme'

export const unstable_settings = { anchor: 'index' }

export default function TabsLayout() {
  const { backgroundColor, isDark, mutedColor, navigationHeaderOptions, tintColor } = useTheme()

  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{
        ...navigationHeaderOptions,
        headerRight: () => (
          <Link asChild href="/settings">
            <Pressable accessibilityLabel="Settings" accessibilityRole="button" className="px-4 py-2">
              <Ionicons color={tintColor} name="settings-outline" size={24} />
            </Pressable>
          </Link>
        ),
        sceneStyle: { backgroundColor },
        tabBarActiveTintColor: tintColor,
        tabBarHideOnKeyboard: true,
        tabBarInactiveTintColor: mutedColor,
        tabBarStyle: {
          backgroundColor,
          borderTopColor: isDark ? '#1F2937' : '#E5E7EB',
        },
      }}
    >
      <Tabs.Screen
        name="explore"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons color={color as string} name={focused ? 'compass' : 'compass-outline'} size={size} />
          ),
          title: 'Explore',
        }}
      />
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons color={color as string} name="scan" size={size} />,
          title: 'Scan',
        }}
      />
      <Tabs.Screen
        name="jar"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons color={color as string} name={focused ? 'wallet' : 'wallet-outline'} size={size} />
          ),
          title: 'Jar',
        }}
      />
    </Tabs>
  )
}
