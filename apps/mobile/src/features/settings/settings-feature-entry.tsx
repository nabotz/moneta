import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import { View } from 'react-native'
import { modeForCluster } from '@/features/buy/util/buy-values'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { useJar } from '@/features/jar/data-access/use-jar'
import { WEEKDAY_LABELS } from '@/features/jar/ui/jar-ui-format'
import { setTheme, useTheme } from '@/features/shell/data-access/use-theme'
import { useMonetaWallet } from '@/features/wallet/data-access/use-moneta-wallet'
import { ellipsify } from '@/features/wallet/util/ellipsify'
import packageJson from '../../../package.json'
import { PreferenceSegments } from './preference-controls'
import { Note, PreferenceHeading, PreferenceRow, SettingsPage } from './preferences'

const appearance = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'System' },
] as const

export function SettingsFeatureEntry() {
  const router = useRouter()
  const { activeTheme } = useTheme()
  const { cluster } = useAppCluster()
  const { account } = useMonetaWallet()
  const mode = modeForCluster(cluster.id)
  const { plan } = useJar({
    mode: mode ?? 'demo',
    walletAddress: mode ? account?.address : undefined,
    observeOnly: true,
    clockEnabled: false,
  })
  const hasPlan = plan.targets.length > 0
  const jarStatus = hasPlan ? 'Off' : 'Set up a weekly plan'
  return (
    <SettingsPage title="Settings">
      <PreferenceHeading>Connection</PreferenceHeading>
      <PreferenceRow
        title="Wallet"
        detail={account ? ellipsify(account.address) : 'Connect a wallet'}
        onPress={() => router.push('/settings/wallet')}
      />
      <PreferenceRow
        title="Network"
        detail={mode === 'demo' ? 'Demo' : mode === 'mainnet' ? 'Mainnet' : 'Choose Mainnet or Demo'}
        onPress={() => router.push('/settings/network')}
      />
      <PreferenceRow
        title="Cluster"
        detail="Configure Solana RPC URLs"
        onPress={() => router.push('/settings/cluster')}
      />
      <PreferenceHeading>Appearance</PreferenceHeading>
      <PreferenceSegments options={appearance} value={activeTheme} onChange={setTheme} />
      <PreferenceHeading>Jar</PreferenceHeading>
      <PreferenceRow
        title="Price moves"
        detail={plan.priceAlerts?.enabled ? plan.priceAlerts.threshold + '% over 7 days' : jarStatus}
        onPress={() => router.navigate({ pathname: '/jar', params: { editPlan: hasPlan ? 'alerts' : 'mix' } })}
      />
      <PreferenceRow
        title="Weekly reminder"
        detail={plan.reminderEnabled ? WEEKDAY_LABELS[plan.weekday] + ' at 9 am' : jarStatus}
        onPress={() => router.navigate({ pathname: '/jar', params: { editPlan: hasPlan ? 'schedule' : 'mix' } })}
      />
      <View className="mt-2">
        <Note>
          {Constants.expoConfig?.name ?? 'Moneta'} v{packageJson.version}
        </Note>
      </View>
    </SettingsPage>
  )
}
