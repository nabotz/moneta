import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { cn } from 'heroui-native/utils'
import type { ComponentProps } from 'react'
import { Pressable, Text, View } from 'react-native'

import type { Theme } from '@/features/shell/data-access/use-theme'
import { setTheme, useTheme } from '@/features/shell/data-access/use-theme'
import { typography } from '@/theme/typography'

type ThemeIcon = ComponentProps<typeof MaterialIcons>['name']

const themeIcons: Record<Theme, ThemeIcon> = {
  dark: 'dark-mode',
  light: 'light-mode',
  system: 'smartphone',
}

export function ShellUiThemeSwitcher() {
  const { activeTheme, backgroundColor, foregroundColor, mutedColor, themes } = useTheme()

  return (
    <View className="flex-row rounded-xl bg-default p-1">
      {themes.map(({ label, name }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: activeTheme === name }}
          className={cn(
            'min-h-12 flex-1 items-center justify-center gap-1 rounded-lg px-2 py-2',
            activeTheme === name && 'bg-foreground',
          )}
          key={name}
          onPress={() => setTheme(name)}
        >
          <MaterialIcons
            color={activeTheme === name ? backgroundColor : mutedColor}
            name={themeIcons[name]}
            size={22}
          />
          <Text style={[typography.label, { color: activeTheme === name ? backgroundColor : foregroundColor }]}>
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}
