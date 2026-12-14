import { Stack, useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { BackHandler, Linking, Text, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Attribution } from '@/features/api/ui/attribution'
import { useBuyLedger } from '@/features/buy/data-access/buy-receipts'
import { buyExplorerLink } from '@/features/buy/ui/buy-ui'
import { modeForCluster } from '@/features/buy/util/buy-values'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { JarCompanyMark } from './jar-company-mark'
import { Note, PreferenceFrame, PreferenceHeading, PreferencePress } from '@/features/settings/preferences'
import { useMonetaWallet } from '@/features/wallet/data-access/use-moneta-wallet'
import { typography } from '@/theme/typography'
import { localWeekKey } from '../util/jar-calendar'
import { confirmedJarReceipts } from '../util/jar-receipts'
import { useJar } from '../data-access/use-jar'
import { formatCents, formatPercentChange } from './jar-ui-format'
import { recapView } from './jar-ui-live-model'

function RecapAmount({ cents }: { cents: number }) {
  const amount = formatCents(cents)
  const decimal = amount.lastIndexOf('.')
  return (
    <Text className="text-foreground" style={[typography.hero, typography.amount]}>
      {amount.slice(0, decimal)}
      <Text className="text-moneta-decimal">{amount.slice(decimal)}</Text>
    </Text>
  )
}

function PaymentLine({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-h-11 flex-row flex-wrap items-center justify-between gap-x-3 py-2">
      <Note>{label}</Note>
      <Text className="shrink text-foreground" style={[typography.strong, typography.amount]}>
        {value}
      </Text>
    </View>
  )
}

export function JarRecapScreen() {
  const router = useRouter()
  const { top } = useSafeAreaInsets()
  const { width, fontScale } = useWindowDimensions()
  const { account } = useMonetaWallet()
  const { cluster } = useAppCluster()
  const mode = modeForCluster(cluster.id)
  const address = mode ? account?.address : undefined
  const { receipts } = useBuyLedger(address, mode)
  const jar = useJar({ mode: mode ?? 'demo', walletAddress: address, receipts, observeOnly: true, clockEnabled: false })
  const [receiptId, setReceiptId] = useState<string>()
  const [linkFailed, setLinkFailed] = useState(false)
  const demoReceipts = jar.recap.receipts
  const assetById = new Map(jar.catalog.map((asset) => [asset.id, asset]))
  const model = recapView(
    jar.recap,
    jar.catalog.map((item) => ({
      assetId: item.id,
      symbol: item.symbol,
      name: item.name,
      logoPath: item.logoPath,
      buyable: !!item.solana?.buyable,
      leveraged: !!item.leveraged,
    })),
  )
  const week = localWeekKey(new Date())
  const targetIds = new Set(jar.plan.targets.map(({ assetId }) => assetId))
  const weeklyReceipts =
    demoReceipts ??
    (mode === 'mainnet' && address
      ? confirmedJarReceipts(receipts, { mode, walletAddress: address }).filter(
          (receipt) => targetIds.has(receipt.assetId) && localWeekKey(new Date(receipt.confirmedAt)) === week,
        )
      : [])
  const latest = weeklyReceipts.reduce<(typeof weeklyReceipts)[number] | undefined>(
    (current, receipt) =>
      !current || Date.parse(receipt.confirmedAt) > Date.parse(current.confirmedAt) ? receipt : current,
    undefined,
  )
  const displayed = weeklyReceipts.find((item) => item.intentId === receiptId)
  useFocusEffect(
    useCallback(() => {
      if (!displayed) return
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        setReceiptId(undefined)
        return true
      })
      return () => back.remove()
    }, [displayed]),
  )
  const wide = width / fontScale >= 330
  const back = () => (displayed ? setReceiptId(undefined) : router.canGoBack() ? router.back() : router.replace('/jar'))
  const title = displayed ? (displayed.mode === 'demo' ? 'Demo receipt' : 'Mainnet receipt') : 'This week'
  return (
    <View style={{ paddingTop: top }} className="flex-1 bg-background">
      <Stack.Screen options={{ headerShown: false, animation: 'none' }} />
      <PreferenceFrame key={title} title={title} onBack={back}>
        {displayed ? (
          <>
            <PreferenceHeading>{assetById.get(displayed.assetId)?.name ?? displayed.assetId}</PreferenceHeading>
            <Text className="text-foreground" style={[typography.screenTitle, typography.amount]}>
              {displayed.quantityUi} {assetById.get(displayed.assetId)?.symbol}
            </Text>
            <PaymentLine
              label={displayed.mode === 'demo' ? 'Simulated payment' : 'Paid in USDC'}
              value={
                displayed.skrPayment
                  ? displayed.skrPayment.amount + ' SKR'
                  : formatCents(displayed.spentCents) + ' USDC'
              }
            />
            {displayed.skrPayment ? (
              <PaymentLine label="USD equivalent" value={formatCents(displayed.spentCents)} />
            ) : null}
            <PaymentLine label="Network" value={displayed.mode === 'demo' ? 'Demo' : 'Mainnet'} />
            {displayed.mode === 'demo' ? (
              <Note>Approved with a wallet message. No funds moved.</Note>
            ) : (
              <>
                <PreferencePress
                  className="min-h-11 justify-center self-start active:opacity-60"
                  onPress={() => {
                    setLinkFailed(false)
                    void Linking.openURL(buyExplorerLink(displayed.signature, false)).catch(() => setLinkFailed(true))
                  }}
                >
                  <Text className="text-foreground" style={typography.strong}>
                    View in Solana Explorer
                  </Text>
                </PreferencePress>
                {linkFailed ? <Note>Solana Explorer could not open. Try again.</Note> : null}
              </>
            )}
          </>
        ) : !address ? (
          <Note>Connect a wallet to see your weekly recap.</Note>
        ) : (
          <>
            {demoReceipts ? (
              <>
                <RecapAmount cents={demoReceipts.reduce((sum, item) => sum + item.spentCents, 0)} />
                <Note>
                  {demoReceipts.length} simulated {demoReceipts.length === 1 ? 'purchase' : 'purchases'} this week
                </Note>
              </>
            ) : model.weekChangePct !== null ? (
              <>
                <Text className="text-foreground" style={[typography.hero, typography.amount]}>
                  {formatPercentChange(model.weekChangePct)}
                </Text>
                <Note>Weekly change in your Jar</Note>
              </>
            ) : null}
            <PreferenceHeading>Saved in your Jar</PreferenceHeading>
            {model.items.length === 0 ? (
              <Note>
                {model.state === 'loading'
                  ? 'Reading this week so far.'
                  : model.state === 'error' || model.state === 'unavailable'
                    ? 'This week could not be read right now.'
                    : 'No purchases to show this week.'}
              </Note>
            ) : null}
            {model.items.map((item) => {
              const receipt = demoReceipts?.find((receipt) => receipt.intentId === item.assetId)
              const asset = assetById.get(receipt?.assetId ?? item.assetId)
              const weeklyChange = receipt ? (asset?.quote?.change7d ?? null) : item.change7d
              return (
                <View key={item.assetId} className="gap-1 py-2">
                  <View className={wide ? 'min-h-12 flex-row items-center gap-3' : 'gap-2'}>
                    <View className="flex-1 flex-row items-center gap-3">
                      <JarCompanyMark
                        assetId={asset?.id ?? item.assetId}
                        symbol={item.symbol}
                        logoPath={asset?.logoPath}
                      />
                      <View className="flex-1">
                        <Text className="text-foreground" style={typography.ticker}>
                          {item.name}
                        </Text>
                        <Note>{receipt ? 'Demo purchase' : item.symbol}</Note>
                      </View>
                    </View>
                    <View className={wide ? 'items-end' : 'flex-row flex-wrap justify-between gap-2'}>
                      {receipt ? (
                        <Text className="text-foreground" style={[typography.strong, typography.amount]}>
                          {formatCents(receipt.spentCents)}
                        </Text>
                      ) : null}
                      {weeklyChange !== null ? (
                        <Text
                          className={weeklyChange < 0 ? 'text-moneta-down' : 'text-moneta-up'}
                          style={[typography.label, typography.amount]}
                        >
                          {formatPercentChange(weeklyChange)}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                  {item.leveraged ? <Note>Leveraged ETF. Gains and losses are multiplied.</Note> : null}
                  {!receipt && item.note ? (
                    <>
                      <Text className="text-foreground" style={typography.body}>
                        {item.note.text}
                      </Text>
                      <Note>{item.note.source}</Note>
                    </>
                  ) : null}
                </View>
              )
            })}
            {model.items.length > 0 ? <Note>Percentages show each token’s price change over 7 days.</Note> : null}
            {model.state === 'stale' || jar.catalogStatus === 'stale-catalog' ? (
              <Note>Market data is from an earlier check.</Note>
            ) : null}
            {latest ? (
              <>
                <PreferenceHeading>Last payment</PreferenceHeading>
                <PaymentLine
                  label={
                    latest.skrPayment ? 'Paid in SKR' : latest.mode === 'demo' ? 'Simulated payment' : 'Paid in USDC'
                  }
                  value={latest.skrPayment ? latest.skrPayment.amount : formatCents(latest.spentCents) + ' USDC'}
                />
                {latest.skrPayment ? (
                  <PaymentLine label="USD equivalent" value={formatCents(latest.spentCents)} />
                ) : null}
                <PreferencePress
                  className="min-h-11 justify-center self-start active:opacity-60"
                  onPress={() => setReceiptId(latest.intentId)}
                >
                  <Text className="text-foreground" style={typography.strong}>
                    View receipt
                  </Text>
                </PreferencePress>
              </>
            ) : null}
            <View className="mt-2">
              <Note>Not financial advice.</Note>
            </View>
          </>
        )}
        <Attribution />
      </PreferenceFrame>
    </View>
  )
}
