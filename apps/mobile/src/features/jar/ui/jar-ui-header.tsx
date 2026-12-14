import { useStore } from '@nanostores/react'
import { useRouter } from 'expo-router'
import { Text, View } from 'react-native'

import { balanceHidden, toggleBalance } from '@/features/shell/data-access/balance-privacy'
import { ShellUiIconButton } from '@/features/shell/ui/shell-ui-icon-button'
import { typography } from '@/theme/typography'

export function JarUiHeader({ showBalanceControl }: { showBalanceControl: boolean }) {
  const hidden = useStore(balanceHidden)
  const router = useRouter()

  return (
    <View className="min-h-11 flex-row items-center gap-1">
      <Text accessibilityRole="header" className="flex-1 text-foreground" style={typography.screenTitle}>
        My Jar
      </Text>
      {showBalanceControl && (
        <ShellUiIconButton
          name={hidden ? 'conceal' : 'view'}
          label={hidden ? 'Show balance' : 'Hide balance'}
          onPress={toggleBalance}
        />
      )}
      <ShellUiIconButton name="wallet" label="Wallet" onPress={() => router.push('/settings/wallet')} />
      <ShellUiIconButton name="settings" label="Settings" onPress={() => router.push('/settings')} />
    </View>
  )
}
