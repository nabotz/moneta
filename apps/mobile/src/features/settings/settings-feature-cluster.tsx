import type { SolanaClusterId } from '@wallet-ui/react-native-kit'
import { useState } from 'react'
import { TextInput, View } from 'react-native'
import { presentError } from '@/features/api/util/present-error'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { ShellUiAction } from '@/features/shell/ui/shell-ui-action'
import { typography } from '@/theme/typography'
import { SettingsPage, PreferenceHeading, PreferenceRow, Note } from './preferences'

const CLUSTER_URL_REQUIRED = 'At least one cluster must have an RPC URL.'

export function SettingsFeatureCluster() {
  const { cluster, clusters, resetClusters, updateClusterUrl, setCluster } = useAppCluster()
  const [selected, setSelected] = useState<SolanaClusterId>()
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<string>()
  const mainnet = clusters.find((cluster) => cluster.id === 'solana:mainnet')
  const clusterOptions = mainnet ? [mainnet, ...clusters.filter((cluster) => cluster !== mainnet)] : clusters
  const item = clusters.find((c) => c.id === selected)
  const url = item ? (drafts[item.id] ?? item.url) : ''
  return (
    <SettingsPage title="Cluster">
      <PreferenceHeading>Solana RPC</PreferenceHeading>
      {clusterOptions.map((c) => (
        <PreferenceRow
          key={c.id}
          title={c.label}
          detail={cluster.id === c.id ? 'Active cluster' : c.isEnabled ? 'RPC URL configured' : 'Set RPC URL'}
          onPress={() => {
            setSelected(c.id)
            setStatus(undefined)
            if (c.isEnabled) setCluster(c.id)
          }}
        />
      ))}
      {item ? (
        <View className="gap-3">
          <PreferenceHeading>{item.label} URL</PreferenceHeading>
          <Note>Leave the URL empty to keep this cluster visible but disabled.</Note>
          <TextInput
            accessibilityLabel="RPC URL"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            className="min-h-14 rounded-2xl bg-moneta-panel px-4 text-foreground"
            style={typography.body}
            placeholder="RPC URL"
            value={url}
            onChangeText={(value) => setDrafts((current) => ({ ...current, [item.id]: value }))}
          />
          <ShellUiAction
            label="Update URL"
            onPress={() => {
              try {
                updateClusterUrl(item.id, url)
                setDrafts((current) => {
                  const next = { ...current }
                  delete next[item.id]
                  return next
                })
                setStatus(item.label + ' URL updated.')
              } catch (error) {
                setStatus(
                  error instanceof Error && error.message === CLUSTER_URL_REQUIRED
                    ? CLUSTER_URL_REQUIRED
                    : presentError(error, 'Moneta could not save this URL. Try again.').message,
                )
              }
            }}
          />
          <ShellUiAction
            label="Reset to default"
            primary={false}
            onPress={() => {
              resetClusters()
              setDrafts({})
              setStatus('Cluster settings reset to default.')
            }}
          />
          {status ? <Note>{status}</Note> : null}
        </View>
      ) : null}
    </SettingsPage>
  )
}
