import { useLocalSearchParams, useRouter } from 'expo-router'
import { Button } from 'heroui-native/button'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Text, View } from 'react-native'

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
import { WalletFeatureAccount } from '@/features/wallet/wallet-feature-account'
import { typography } from '@/theme/typography'

import { jarReminderManager } from '../data-access/expo-jar-reminders'
import { useJar } from '../data-access/use-jar'
import type { JarMode, JarPlan } from '../util/jar-plan'
import { JarUiAccountHeading } from './jar-ui-account'
import { JarPlanPanel } from './jar-plan-panel'
import { holdingsView, nextSaveView, recapView } from './jar-ui-live-model'
import { addAssetToMix } from './jar-ui-validation'

export function JarFeatureEntry() {
  const { cluster } = useAppCluster()
  const { account, connect, disconnect } = useMonetaWallet()
  const mode = modeForCluster(cluster.id)
  const activeWallet = mode ? account?.address : undefined
  const previousWallet = useRef(activeWallet)

  useEffect(() => {
    if (previousWallet.current && !activeWallet) void jarReminderManager.sync(null)
    previousWallet.current = activeWallet
  }, [activeWallet])

  return (
    <ShellUiPage contentContainerClassName="px-5 py-3" contentClassName="gap-4" keyboardShouldPersistTaps="handled">
      {account ? (
        <>
          <JarUiAccountHeading address={account.address} />
          {mode ? (
            <ConnectedJar key={mode + ':' + account.address} mode={mode} walletAddress={account.address} />
          ) : (
            <Text className="text-muted" style={typography.body}>
              Choose Mainnet or Demo in Settings to use your Jar.
            </Text>
          )}
          <WalletFeatureAccount account={account} connect={connect} disconnect={disconnect} />
        </>
      ) : (
        <View className="gap-2">
          <Text className="text-foreground" style={typography.title}>
            Your Jar
          </Text>
          <Text className="text-muted" style={typography.body}>
            Connect a wallet to set up a weekly saving plan and see your holdings.
          </Text>
          <WalletUiConnectButton connect={connect} size="lg">
            Connect wallet
          </WalletUiConnectButton>
          <Attribution />
        </View>
      )}
    </ShellUiPage>
  )
}

type JarDraft = { plan: JarPlan; initialStep?: 'mix' | 'schedule' | 'alerts' } & (
  { source: 'editor' } | { source: 'basket'; targets: string }
)

function ConnectedJar({ mode, walletAddress }: { mode: JarMode; walletAddress: string }) {
  const router = useRouter()
  const { targets, addAsset, reviewSave, editPlan } = useLocalSearchParams<{
    targets?: string | string[]
    addAsset?: string | string[]
    reviewSave?: string | string[]
    editPlan?: string | string[]
  }>()
  const ledger = useBuyLedger(walletAddress, mode)
  const jar = useJar({
    mode,
    walletAddress,
    receipts: ledger.receipts,
    pendingOccurrenceId: ledger.pending?.jarOccurrenceId,
    proposedTargets: targets,
  })
  const [localDraft, setDraft] = useState<JarDraft | null>(null)
  const [commitError, setCommitError] = useState(false)
  const [dismissedAsset, setDismissedAsset] = useState<string>()
  const consumedReview = useRef(false)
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
    if (route) router.push(route)
  }, [jar, mode, reviewSave, router])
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
  const holdings = holdingsView(jar.demoPortfolio ?? jar.valuation)
  const lastBuy = jar.latestDemoReceipt
  const latestSkrBuy = lastBuy?.skrPayment
    ? {
        amount: lastBuy.skrPayment.amount,
        asset: catalog.find(({ assetId }) => assetId === lastBuy.assetId)?.name ?? lastBuy.assetId,
      }
    : undefined
  const initialStep = editPlan === 'mix' || editPlan === 'schedule' || editPlan === 'alerts' ? editPlan : undefined
  const draft: JarDraft | null =
    localDraft ??
    (initialStep && catalogState === 'ready'
      ? { plan: jar.plan, source: 'editor', initialStep: jar.plan.targets.length ? initialStep : 'mix' }
      : null)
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
    }
  }

  return (
    <>
      {selectedAsset && proposedMix && !draft ? (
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
      {alreadyAdded && !draft && (
        <Text className="text-muted" style={typography.body}>
          {selectedAsset.name} is already in your mix.
        </Text>
      )}
      {proposal?.ok && typeof targets === 'string' && !draft ? (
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
        commitError={commitError}
        initialStep={draft?.initialStep}
        mode={mode}
        catalog={catalog}
        catalogState={catalogState}
        draft={draft?.plan ?? null}
        draftSource={draft?.source}
        holdings={holdings}
        isSimulated={mode === 'demo'}
        latestSkrBuy={latestSkrBuy}
        nextSave={nextSaveView(jar.nextSave, catalog)}
        onCancelEdit={() => {
          clearDraftParams()
          setDraft(null)
          setCommitError(false)
        }}
        onCommit={commit}
        onDraftChange={(plan) => {
          if (draft) setDraft({ ...draft, plan })
          setCommitError(false)
        }}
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
    </>
  )
}
