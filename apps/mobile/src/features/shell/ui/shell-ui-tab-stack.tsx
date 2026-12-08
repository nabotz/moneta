import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { Link } from 'expo-router'
import { Stack } from 'expo-router/stack'
import type { ReactNode } from 'react'
import { Pressable } from 'react-native'

import { useTheme } from '@/features/shell/data-access/use-theme'

export function ShellUiTabStack({ title, headerTitle }: { title: string; headerTitle?: () => ReactNode }) {
  const { backgroundColor, navigationHeaderOptions, tintColor } = useTheme()

  return (
    <Stack screenOptions={{ ...navigationHeaderOptions, contentStyle: { backgroundColor } }}>
      <Stack.Screen
        name="index"
        options={{
          title,
          headerTitle: headerTitle ?? title,
          headerRight: () => (
            <Link asChild href="/settings">
              <Pressable
                accessibilityLabel="Settings"
                accessibilityRole="button"
                className="size-12 items-center justify-center"
              >
                <MaterialIcons color={tintColor} name="settings" size={24} />
              </Pressable>
            </Link>
          ),
        }}
      />
    </Stack>
  )
}
