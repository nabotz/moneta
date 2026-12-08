import Constants from 'expo-constants'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { Link } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { ShellUiThemeSwitcher } from '@/features/shell/ui/shell-ui-theme-switcher'
import { typography } from '@/theme/typography'
import packageJson from '../../../package.json'

export function SettingsFeatureEntry() {
  const { tintColor } = useTheme()
  const appName = Constants.expoConfig?.name ?? 'Mobile'
  const appVersion = packageJson.version

  return (
    <ShellUiPage contentClassName="flex-1 justify-between gap-0">
      <View className="gap-6">
        <Link asChild href="/settings/cluster">
          <Pressable
            accessibilityRole="button"
            className="min-h-12 flex-row items-center gap-3 border-b border-border py-3"
          >
            <MaterialIcons color={tintColor} name="dns" size={22} />
            <View className="flex-1">
              <Text className="text-foreground" style={typography.strong}>
                Cluster
              </Text>
              <Text className="text-muted" style={typography.caption}>
                Solana network for your wallet
              </Text>
            </View>
            <MaterialIcons color={tintColor} name="chevron-right" size={22} />
          </Pressable>
        </Link>
        <View className="gap-2">
          <Text className="text-foreground" style={typography.strong}>
            Appearance
          </Text>
          <ShellUiThemeSwitcher />
        </View>
      </View>
      <Text className="w-full py-3 text-center text-muted">{`${appName} v${appVersion}`}</Text>
    </ShellUiPage>
  )
}
