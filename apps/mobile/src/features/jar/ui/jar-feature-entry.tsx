import { useIsFocused, useLocalSearchParams, useNavigation, useRouter } from 'expo-router'
import { Button } from 'heroui-native/button'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react'
import { Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useCSSVariable } from 'uniwind'

import { Attribution } from '@/features/api/ui/attribution'
import { isMockApi } from '@/features/api/data-access/moneta-api'
import { useBuyLedger } from '@/features/buy/data-access/buy-receipts'
import { modeForCluster } from '@/features/buy/util/buy-values'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { formatMoney } from '@/features/explore/util/format'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { playActionHaptic } from '@/features/shell/util/action-haptics'
import { useMonetaWallet } from '@/features/wallet/data-access/use-moneta-wallet'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { typography } from '@/theme/typography'

import { jarReminderManager } from '../data-access/expo-jar-reminders'
import { useJar } from '../data-access/use-jar'
import type { JarMode, JarPlan } from '../util/jar-plan'
import { JarPlanEditor } from './jar-plan-editor'
import { JarPlanPanel } from './jar-plan-panel'
import { JarUiHeader } from './jar-ui-header'
import { holdingsView, nextSaveView, recapView } from './jar-ui-live-model'
import { addAssetToMix } from './jar-ui-validation'
import { isExploreOrigin } from '../util/jar-navigation'

export function JarFeatureEntry() {
  const { cluster } = useAppCluster()
  const { account, connect } = useMonetaWallet()
  const backgroundColor = useCSSVariable('--background') as string
  const mode = modeForCluster(cluster.id)
  const activeWallet = mode ? account?.address : undefined
  const previousWallet = useRef(activeWallet)

  useEffect(() => {
    if (previousWallet.current && !activeWallet) void jarReminderManager.sync(null)
    previousWallet.current = activeWallet
  }, [activeWallet])

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor }}>
      {account && mode ? (
        <ConnectedJar key={mode + ':' + account.address} mode={mode} walletAddress={account.address} />
      ) : (
        <JarPage>
          {account ? (
            <Text className="text-muted" style={typography.body}>
              Choose Mainnet or Demo in Settings to use your Jar.
            </Text>
          ) : (
            <View className="gap-2">
              <Text className="text-muted" style={typography.body}>
                Connect a wallet to set up a weekly saving plan and see your holdings.
              </Text>
              <WalletUiConnectButton connect={connect} size="lg">
                Connect wallet
              </WalletUiConnectButton>
              <Attribution />
            </View>
          )}
        </JarPage>
      )}
    </SafeAreaView>
  )
}

function JarPage({ children, connected = false }: PropsWithChildren<{ connected?: boolean }>) {
  return (
    <ShellUiPage contentContainerClassName="px-5 py-3" contentClassName="gap-4" keyboardShouldPersistTaps="handled">
      <JarUiHeader showBalanceControl={connected} />
      {children}
    </ShellUiPage>
  )
}

type JarDraft = { plan: JarPlan; initialStep?: 'mix' | 'schedule' | 'alerts' } & (
  { source: 'editor' } | { source: 'basket'; targets: string }
)

function ConnectedJar({ mode, walletAddress }: { mode: JarMode; walletAddress: string }) {
  const router = useRouter()
  const navigation = useNavigation()
  const focused = useIsFocused()
  const { targets, addAsset, reviewSave, editPlan, from } = useLocalSearchParams<{
    targets?: string | string[]
    addAsset?: string | string[]
    reviewSave?: string | string[]
    editPlan?: string | string[]
    from?: string | string[]
  }>()
  const ledger = useBuyLedger(walletAddress, mode)
  const jar = useJar({
    mode,
    walletAddress,
    receipts: ledger.receipts,
    pendingOccurrenceId: ledger.pending?.jarOccurrenceId,
    proposedTargets: targets,
    clockEnabled: focused,
  })
  const [localDraft, setDraft] = useState<JarDraft | null>(null)
  const [commitError, setCommitError] = useState(false)
  const [dismissedAsset, setDismissedAsset] = useState<string>()
  const consumedReview = useRef(false)
  const returningFromExploreReview = useRef(false)
  useEffect(() => {
    if (focused && returningFromExploreReview.current) {
      returningFromExploreReview.current = false
      router.replace('/explore')
    }
  }, [focused, router])
  useEffect(() => {
    if (!reviewSave) {
      consumedReview.current = false
      return
    }
    if (reviewSave !== mode || consumedReview.current || jar.catalogStatus === 'loading') return
    if (jar.nextSave?.status === 'loading') return
    consumedReview.current = true
    const route = jar.reviewBuy()
    router.setParams({ reviewSave: undefined })
    if (route) {
      if (isExploreOrigin(from)) returningFromExploreReview.current = true
      router.push(route)
    }
  }, [from, jar, mode, reviewSave, router])
  const catalog = useMemo(
    () =>
      jar.catalog.map((item) => ({
        assetId: item.id,
        symbol: item.symbol,
        name: item.name,
        buyable: Boolean(item.solana?.buyable),
        leveraged: Boolean(item.leveraged),
        logoPath: item.logoPath,
        priceLabel: item.quote ? formatMoney(item.quote.price, item.quote.currency) : undefined,
        change7d: item.quote?.change7d,
      })),
    [jar.catalog],
  )
  const catalogState =
    jar.catalogStatus === 'stale-catalog' ? 'stale' : jar.catalogStatus === 'sample-data' ? 'ready' : jar.catalogStatus
  const initialStep = editPlan === 'mix' || editPlan === 'schedule' || editPlan === 'alerts' ? editPlan : undefined
  const draft: JarDraft | null =
    localDraft ??
    (initialStep && catalogState === 'ready'
      ? { plan: jar.plan, source: 'editor', initialStep: jar.plan.targets.length ? initialStep : 'mix' }
      : null)
  const editing = draft !== null
  useLayoutEffect(() => {
    if (!editing || !focused) return
    const tabs = navigation.getParent()
    tabs?.setOptions({ tabBarStyle: { display: 'none' } })
    return () => tabs?.setOptions({ tabBarStyle: undefined })
  }, [editing, focused, navigation])

  const proposal = jar.basketProposal
  const selectedAsset =
    typeof addAsset === 'string' && addAsset !== dismissedAsset && catalogState === 'ready'
      ? catalog.find((item) => item.assetId === addAsset && item.buyable)
      : undefined
  const proposedMix = selectedAsset ? addAssetToMix(jar.plan.targets, selectedAsset.assetId) : undefined
  const alreadyAdded = selectedAsset && jar.plan.targets.some((target) => target.assetId === selectedAsset.assetId)

  function clearDraftParams() {
    if (initialStep) router.setParams({ editPlan: undefined })
    if (draft?.source === 'basket' && targets === draft.targets) router.setParams({ targets: undefined })
  }

  function commit(next: JarPlan) {
    const result = jar.commitPlan(next)
    setCommitError(!result.ok)
    if (result.ok) {
      playActionHaptic('confirm')
      setDraft(null)
      clearDraftParams()
      if (isExploreOrigin(from)) router.replace('/explore')
    }
  }

  if (draft) {
    return (
      <JarPlanEditor
        key={draft.source}
        catalog={catalog}
        catalogState={catalogState}
        commitError={commitError}
        draft={draft.plan}
        draftSource={draft.source}
        initialStep={draft.initialStep}
        mode={mode}
        onCancel={() => {
          clearDraftParams()
          setDraft(null)
          setCommitError(false)
          if (isExploreOrigin(from)) router.replace('/explore')
        }}
        onChange={(plan) => {
          setDraft({ ...draft, plan })
          setCommitError(false)
        }}
        onCommit={commit}
        onRequestReminderPermission={jar.requestReminderPermission}
        reminder={{ state: jar.reminderStatus }}
      />
    )
  }

  const holdings = holdingsView(jar.demoPortfolio ?? jar.valuation)
  const lastBuy = jar.latestDemoReceipt
  const latestSkrBuy = lastBuy?.skrPayment
    ? {
        amount: lastBuy.skrPayment.amount,
        asset: catalog.find(({ assetId }) => assetId === lastBuy.assetId)?.name ?? lastBuy.assetId,
      }
    : undefined

  return (
    <JarPage connected>
      {selectedAsset && proposedMix ? (
        <Button
          className="min-h-12 rounded-full"
          onPress={() => {
            setDraft({ plan: { ...jar.plan, targets: proposedMix }, source: 'editor' })
            setDismissedAsset(selectedAsset.assetId)
          }}
          variant="outline"
        >
          Review adding {selectedAsset.name}
        </Button>
      ) : null}
      {alreadyAdded && (
        <Text className="text-muted" style={typography.body}>
          {selectedAsset.name} is already in your mix.
        </Text>
      )}
      {proposal?.ok && typeof targets === 'string' ? (
        <Button
          className="min-h-12 rounded-xl"
          onPress={() => setDraft({ plan: { ...jar.plan, targets: proposal.value }, source: 'basket', targets })}
          variant="outline"
        >
          Review suggested mix
        </Button>
      ) : null}
      {proposal && !proposal.ok ? (
        <Text className="text-muted" style={typography.body}>
          This suggested mix could not be opened. You can still edit your plan.
        </Text>
      ) : null}
      <JarPlanPanel
        mode={mode}
        catalog={catalog}
        holdings={holdings}
        isSimulated={mode === 'demo'}
        latestSkrBuy={latestSkrBuy}
        nextSave={nextSaveView(jar.nextSave, catalog)}
        onEdit={() => setDraft({ plan: jar.plan, source: 'editor' })}
        onRequestReminderPermission={jar.requestReminderPermission}
        onRetry={() => void jar.retry()}
        onReviewBuy={() => {
          const route = jar.reviewBuy()
          if (route) router.push(route)
          else void jar.retry()
        }}
        plan={jar.plan}
        recap={recapView(jar.recap, catalog)}
        reminder={{ state: jar.reminderStatus }}
      />
      {isMockApi && mode === 'mainnet' ? (
        <Text className="text-muted" style={typography.caption}>
          Mainnet holdings require live market data.
        </Text>
      ) : null}
    </JarPage>
  )
}
