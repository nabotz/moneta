import { address } from '@solana/kit'
import { Link, Stack, useRouter } from 'expo-router'
import { type ComponentProps, type PropsWithChildren, useState } from 'react'
import { Linking, ScrollView, Share, Text, TextInput, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useCSSVariable } from 'uniwind'
import { useReducedMotion } from 'react-native-reanimated'

import { isMockApi } from '@/features/api/data-access/moneta-api'
import { Attribution } from '@/features/api/ui/attribution'
import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import { ShellUiMoney } from '@/features/shell/ui/shell-ui-money'
import { WeeklySaveMix } from '@/features/jar/ui/weekly-save-mix'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiAction } from '@/features/shell/ui/shell-ui-action'
import { ShellUiPinTag } from '@/features/shell/ui/shell-ui-pin-tag'
import { useGetPrimarySkrDomain } from '@/features/wallet/data-access/use-get-primary-skr-domain'
import { useHasSeekerGenesisToken } from '@/features/wallet/data-access/use-has-seeker-genesis-token'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { typography } from '@/theme/typography'
import type { BuyReceipt } from '../data-access/buy-receipts'
import { BUY_SLIPPAGE_BPS, HIGH_PRICE_IMPACT } from '../data-access/jupiter-build'
import { useBuyFlow } from '../data-access/use-buy-flow'
import { dollarsToCents, formatCents, formatSkrPrice, type parseBuyRoute } from '../util/buy-values'
import { formatSkrTime } from '../util/demo-skr-payment'
import { BuySuccess } from './buy-success'
import { ApprovalReturn } from './approval-return'
import { BuyDemoPayment } from './buy-demo-payment'
import { BuyQuoteRetry } from './buy-quote-retry'
import { BuyButton, BuyRow, BuyWarning, buyExplorerLink, formatQuantity, formatUsd } from './buy-ui'

type Route = NonNullable<ReturnType<typeof parseBuyRoute>>

export function BuyHeader({ title }: { title: string }) {
  const { navigationHeaderOptions } = useTheme()
  return <Stack.Screen options={{ ...navigationHeaderOptions, headerTitleAlign: 'center', title, headerShown: true }} />
}

export function BuyFeatureEntry({ route }: { route: Route }) {
  const router = useRouter()
  const { bottom } = useSafeAreaInsets()
  const [amount, setAmount] = useState(formatCents(route.cents))
  const { width, fontScale } = useWindowDimensions()
  const amountStyle =
    (amount.length + 1) * 35 * fontScale <= width - 40
      ? typography.reviewAmount
      : (amount.length + 1) * 25 * fontScale <= width - 40
        ? typography.hero
        : typography.quote
  const [submittedId, setSubmittedId] = useState<string>()
  const [detailsId, setDetailsId] = useState<string>()
  const [linkError, setLinkError] = useState<string>()
  const cents = dollarsToCents(amount)
  const flow = useBuyFlow(route.assetId, cents, route.jarOccurrenceId)
  const { mode, asset, catalog, receipt, receiptAsset, prepared, pending, busy, notice, taker } = flow
  const buy = prepared?.prepared
  const demo = mode === 'demo'

  function done() {
    flow.markReceiptSeen()
    if (router.canGoBack()) router.back()
    else router.replace('/explore')
  }

  function openSignature(signature: string, demoSignature: boolean) {
    setLinkError(undefined)
    void Linking.openURL(buyExplorerLink(signature, demoSignature)).catch(() =>
      setLinkError('Solana Explorer could not open. Copy the signature to check it later.'),
    )
  }

  function viewJar() {
    flow.markReceiptSeen()
    router.replace('/jar')
  }

  if (receipt) {
    if (receipt.intentId === submittedId && detailsId !== receipt.intentId)
      return (
        <BuySuccess
          key={receipt.intentId}
          receipt={receipt}
          asset={receiptAsset}
          onJar={viewJar}
          onReceipt={() => setDetailsId(receipt.intentId)}
        />
      )

    const messageProof = receipt.proof?.kind === 'wallet-message'
    return (
      <View className="flex-1 bg-background" style={{ paddingBottom: bottom }}>
        <BuyHeader title={receipt.mode === 'demo' ? 'Demo confirmed' : 'Confirmed'} />
        <Receipt
          key={receipt.intentId}
          receipt={receipt}
          assetName={receiptAsset?.name ?? receipt.assetId}
          assetSymbol={receiptAsset?.symbol}
          attributed={Boolean(receiptAsset)}
          linkError={linkError}
          onDone={done}
        >
          {receipt.mode === 'demo' ? (
            <ShellUiAction
              label="View Jar"
              onPress={() => {
                flow.markReceiptSeen()
                router.replace('/jar')
              }}
              primary={false}
            />
          ) : null}
          {!messageProof ? (
            <ShellUiAction
              label="View on Solana Explorer"
              onPress={() => openSignature(receipt.signature, receipt.mode === 'demo')}
              primary={false}
            />
          ) : null}
        </Receipt>
      </View>
    )
  }

  if (!pending?.signature && (flow.declined || (busy === 'submit' && prepared))) {
    const payment = buy?.mode === 'demo' ? buy.skrQuote?.payment : undefined
    const cost = payment ? payment.amount + ' SKR' : prepared ? formatUsd(prepared.cents / 100) : ''
    const request = demo ? 'Sign the Demo message for' : 'Review the Mainnet purchase of'
    return (
      <ApprovalReturn
        key={flow.declined ? 'declined' : 'signing'}
        declined={flow.declined}
        onReview={flow.dismissDecline}
        description={
          request +
          ' ' +
          cost +
          ' of ' +
          (prepared?.catalog.asset.name ?? route.assetId) +
          '. Return here to see the result.'
        }
      />
    )
  }

  const loading = catalog.isPending || busy === 'review'
  const eligibilityError = flow.quoteError

  const invalidNetwork =
    !mode ||
    (mode === 'demo' && flow.wallet.chain !== 'solana:devnet') ||
    (mode === 'mainnet' && flow.wallet.chain !== 'solana:mainnet')
  const reviewAllowed = !invalidNetwork && Boolean(cents) && flow.quoteReady
  const sampleMainnet = mode === 'mainnet' && isMockApi
  const status = flow.settlementError ?? notice ?? linkError

  return (
    <View className="flex-1 bg-background" style={{ paddingBottom: bottom }}>
      <BuyHeader title={pending ? 'Confirming purchase' : demo ? 'Review demo buy' : 'Review buy'} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-4 px-5 pb-7 pt-4">
        {pending ? (
          <View className="gap-3">
            <Text className="text-foreground" style={typography.title}>
              {busy === 'submit' ? 'Waiting for your wallet' : 'Waiting for Solana confirmation'}
            </Text>
            <Text className="text-muted" style={typography.body}>
              Purchase on mainnet
            </Text>
            {pending.signature ? <BuyRow label="Signature" value={pending.signature} amount={false} divider /> : null}
            {pending.signature ? (
              <BuyButton secondary onPress={() => pending.signature && openSignature(pending.signature, false)}>
                View on Solana Explorer
              </BuyButton>
            ) : null}
          </View>
        ) : (
          <>
            {asset ? (
              <View className="items-center gap-3">
                <ExploreUiCompanyMark symbol={asset.symbol} logoPath={asset.logoPath} size={60} />
                <View className="flex-row flex-wrap items-baseline justify-center gap-x-2">
                  <Text className="text-center text-foreground" style={typography.section}>
                    {asset.name}
                  </Text>
                  <Text className="text-center text-moneta-secondary" style={typography.label}>
                    {asset.symbol}
                    {asset.solana?.issuer ? ` / ${asset.solana.issuer}` : ''}
                  </Text>
                </View>
              </View>
            ) : null}
            {!catalog.isPending && !catalog.isError && asset ? (
              <View className="gap-1">
                <Text className="text-center text-moneta-secondary" style={typography.label}>
                  {demo ? 'Simulated amount in USD' : 'Pay in USDC'}
                </Text>
                {route.jarOccurrenceId ? (
                  <ShellUiMoney value={`$${amount}`} style={[amountStyle, { textAlign: 'center' }]} />
                ) : (
                  <View className="min-h-16 flex-row items-center justify-center rounded-3xl bg-moneta-panel px-3 py-1">
                    <Text accessible={false} className="text-foreground" style={[amountStyle, typography.amount]}>
                      $
                    </Text>
                    <TextInput
                      accessibilityLabel={demo ? 'Amount in USD' : 'Amount in USDC'}
                      className="min-h-14 min-w-16 shrink text-foreground"
                      editable={!busy}
                      inputMode="decimal"
                      maxLength={19}
                      onChangeText={setAmount}
                      selectTextOnFocus
                      style={[amountStyle, typography.amount, { padding: 0 }]}
                      value={amount}
                    />
                  </View>
                )}
                {!cents ? (
                  <Text accessibilityLiveRegion="polite" className="text-muted" style={typography.caption}>
                    Enter a positive amount with up to two decimal places.
                  </Text>
                ) : null}
              </View>
            ) : null}
            {demo && !catalog.isPending && !catalog.isError && asset && !eligibilityError ? (
              <BuyDemoPayment {...flow.demoPayment} disabled={Boolean(busy)} />
            ) : null}
            {invalidNetwork ? (
              <View className="gap-2">
                <Text className="text-muted" style={typography.body}>
                  Choose Mainnet or Demo in Settings to continue.
                </Text>
                <BuyButton secondary onPress={() => router.push('/settings/network')}>
                  Open network settings
                </BuyButton>
              </View>
            ) : (
              <Text className="text-muted" style={typography.body}>
                {demo
                  ? 'Sign a wallet message to add a simulated holding. No funds are needed.'
                  : 'Mainnet uses real USDC and SOL. The swap may also create a token account with a SOL deposit.'}
              </Text>
            )}
            {loading ? (
              <View
                accessible
                accessibilityLabel={catalog.isPending ? 'Loading catalog' : 'Preparing buy review'}
                accessibilityLiveRegion="polite"
                accessibilityRole="progressbar"
                className="gap-4 py-2"
              >
                {[0, 1, 2].map((row) => (
                  <View key={row} className="flex-row justify-between gap-4">
                    <View className="h-4 w-32 rounded-sm bg-default" />
                    <View className="h-4 w-16 rounded-sm bg-default" />
                  </View>
                ))}
              </View>
            ) : null}
            {eligibilityError ? (
              <BuyQuoteRetry
                message={eligibilityError}
                disabled={catalog.isFetching || Boolean(busy)}
                onRetry={flow.retryQuote}
              />
            ) : null}
            {route.jarOccurrenceId &&
            taker &&
            mode &&
            !invalidNetwork &&
            catalog.data &&
            !catalog.isError &&
            !eligibilityError ? (
              <WeeklySaveMix
                amountCents={route.cents}
                assetId={route.assetId}
                mode={mode}
                occurrenceId={route.jarOccurrenceId}
                walletAddress={taker}
              />
            ) : null}
            {prepared && buy ? (
              <View className="gap-3 rounded-3xl bg-moneta-panel p-4">
                <BuyRow
                  label={demo ? 'Simulated holding' : 'Estimated output'}
                  value={`${formatQuantity(buy.quantityUi)} ${asset?.symbol ?? ''}`}
                />
                {buy.mode === 'mainnet' ? (
                  <>
                    <BuyRow label="Minimum output" value={`${formatQuantity(buy.minimumUi)} ${asset?.symbol ?? ''}`} />
                    <BuyRow
                      label="Price impact"
                      value={
                        buy.swap.priceImpact === undefined
                          ? 'Unavailable'
                          : `${(buy.swap.priceImpact * 100).toFixed(2)}%`
                      }
                    />
                    <BuyRow label="Slippage tolerance" value={`${(BUY_SLIPPAGE_BPS / 100).toFixed(2)}%`} />
                    <BuyRow
                      label="Effective price per token"
                      value={formatUsd(prepared.cents / 100 / Number(buy.quantityUi))}
                    />
                  </>
                ) : null}
                <BuyRow
                  label={isMockApi ? 'Sample token price' : 'CoinGecko token price'}
                  value={formatUsd(prepared.catalog.quote.price)}
                />
                {buy.mode === 'mainnet' ? (
                  <BuyRow
                    label="Estimated network fee"
                    value={
                      buy.fee === null
                        ? 'Unavailable'
                        : `${(Number(buy.fee) / 1_000_000_000).toFixed(9).replace(/0+$/, '')} SOL`
                    }
                  />
                ) : null}
              </View>
            ) : null}
            {buy?.mode === 'mainnet' &&
            buy.swap.priceImpact !== undefined &&
            buy.swap.priceImpact >= HIGH_PRICE_IMPACT ? (
              <BuyWarning>Price impact is high. This trade may move the pool price. Try a smaller amount.</BuyWarning>
            ) : null}
            {asset?.leveraged ? (
              <BuyWarning>
                This leveraged ETF resets daily and can lose value quickly. Returns over multiple days can differ from
                its daily target.
              </BuyWarning>
            ) : null}
            {sampleMainnet ? (
              <Text className="text-muted" style={typography.body}>
                Sample catalog. Mainnet signing requires live CoinGecko prices.
              </Text>
            ) : null}
            <View className="gap-1">
              <Text className="text-muted" style={typography.caption}>
                Not financial advice.
              </Text>
              {catalog.data && (!demo || flow.demoPayment.selected !== 'SKR') ? <Attribution /> : null}
            </View>
          </>
        )}
        {flow.signingFailed ? (
          <Text accessibilityRole="header" className="text-foreground" style={typography.section}>
            Wallet could not sign
          </Text>
        ) : null}
        {status ? (
          <Text accessibilityLiveRegion="polite" className="text-foreground" style={typography.body}>
            {status}
          </Text>
        ) : null}
      </ScrollView>
      {!invalidNetwork ? (
        <View className={pending ? 'border-t border-border px-4 py-3' : 'px-4 py-3'}>
          {pending ? (
            <BuyButton disabled={busy === 'submit'} onPress={() => void flow.recheck()}>
              {busy === 'submit' ? 'Waiting for wallet' : 'Check confirmation'}
            </BuyButton>
          ) : !taker ? (
            <WalletUiConnectButton connect={flow.wallet.connect}>Connect wallet</WalletUiConnectButton>
          ) : buy ? (
            <BuyButton
              disabled={Boolean(busy) || sampleMainnet || !reviewAllowed}
              gold
              onPress={() => {
                setSubmittedId(prepared?.intentId)
                void flow.run('submit')
              }}
            >
              {busy === 'submit'
                ? 'Waiting for wallet'
                : demo
                  ? 'Sign Demo message'
                  : `Buy ${asset?.symbol ?? 'token'}`}
            </BuyButton>
          ) : (
            <BuyButton
              disabled={loading || !reviewAllowed || Boolean(busy)}
              gold
              onPress={() => void flow.run('review')}
            >
              {busy === 'review' ? 'Preparing review' : demo ? 'Review demo amount' : 'Get swap quote'}
            </BuyButton>
          )}
        </View>
      ) : null}
    </View>
  )
}

function ReceiptRow(props: ComponentProps<typeof BuyRow>) {
  return <BuyRow {...props} divider />
}

function Receipt({
  receipt,
  assetName,
  assetSymbol,
  attributed,
  linkError,
  onDone,
  children,
}: PropsWithChildren<{
  receipt: BuyReceipt
  assetName: string
  assetSymbol?: string
  attributed: boolean
  linkError?: string
  onDone(): void
}>) {
  const demo = receipt.mode === 'demo'
  const skrPayment = demo ? receipt.skrPayment : undefined
  const reduceMotion = useReducedMotion()
  const pinGold = useCSSVariable('--moneta-gold') as string
  const quantity = formatQuantity(receipt.quantityUi)
  const messageProof = receipt.proof?.kind === 'wallet-message'
  const owner = address(receipt.walletAddress)
  const { data: skrDomain } = useGetPrimarySkrDomain(owner)
  const { data: seekerVerified } = useHasSeekerGenesisToken(owner)
  const [shareError, setShareError] = useState<string>()

  async function shareReceipt() {
    setShareError(undefined)
    try {
      await Share.share({
        message: `Moneta receipt\n${demo ? 'Simulated Demo buy' : 'Real Mainnet buy'} of ${assetName}.\nSeeker verified`,
      })
    } catch {
      setShareError('Could not open the share sheet. Tap Share receipt to try again.')
    }
  }

  return (
    <>
      <ScrollView className="flex-1" contentContainerClassName="gap-5 px-4 pb-7 pt-3">
        <View className="gap-2">
          <ShellUiPinTag
            animate={!reduceMotion}
            style={{ alignSelf: 'flex-start' }}
            text={assetSymbol ?? (demo ? 'Demo' : assetName)}
          />
          <Text accessibilityRole="header" className="text-foreground" style={typography.title}>
            {demo ? 'Simulated buy' : 'You now own'}
          </Text>
          <Text className="text-foreground" maxFontSizeMultiplier={1.6} style={[typography.hero, typography.amount]}>
            {quantity}
          </Text>
          <Text className="text-foreground" style={typography.title}>
            {`${assetName} tokens`}
          </Text>
          <Text className="text-muted" style={[typography.body, typography.amount]}>
            {skrPayment
              ? `Simulated, paid with ${skrPayment.amount} SKR`
              : `${demo ? 'Simulated' : 'Spent'} ${formatUsd(receipt.spentCents / 100)} USDC`}
          </Text>
          {seekerVerified ? (
            <Text className="self-start rounded-md bg-default px-2 py-1 text-foreground" style={typography.label}>
              Seeker verified
            </Text>
          ) : null}
        </View>
        <View accessible={false} style={{ backgroundColor: pinGold, height: 2 }} />
        <View>
          {skrPayment ? (
            <>
              <ReceiptRow label="USD equivalent" value={formatUsd(receipt.spentCents / 100)} />
              <ReceiptRow label="CoinGecko price" value={formatSkrPrice(skrPayment.priceUsd)} />
              <ReceiptRow label="Price time" value={formatSkrTime(skrPayment.updatedAt)} amount={false} />
            </>
          ) : null}
          {!demo ? (
            <ReceiptRow
              label="Price paid per token"
              value={formatUsd(receipt.spentCents / 100 / Number(receipt.quantityUi))}
            />
          ) : null}
          <ReceiptRow label="Wallet" value={skrDomain || receipt.walletAddress} amount={false} />
          <ReceiptRow
            label={messageProof ? 'Mode' : 'Network'}
            value={messageProof ? 'Demo' : demo ? 'Demo on devnet' : 'Solana mainnet'}
            amount={false}
          />
          <ReceiptRow
            label={messageProof ? 'Signed' : 'Finalized'}
            value={new Date(receipt.confirmedAt).toLocaleString('en-US')}
            amount={false}
          />
          <ReceiptRow
            label={messageProof ? 'Wallet message signature' : 'Signature'}
            value={receipt.signature}
            amount={false}
          />
        </View>
        {attributed || skrPayment ? <Attribution /> : null}
        {linkError ? (
          <Text className="text-muted" style={typography.body}>
            {linkError}
          </Text>
        ) : null}
      </ScrollView>
      <View className="gap-1 border-t border-border px-4 py-3">
        {children}
        {seekerVerified ? (
          <>
            <ShellUiAction label="Share receipt" onPress={() => void shareReceipt()} primary={false} />
            {shareError ? (
              <Text accessibilityLiveRegion="polite" className="text-foreground" style={typography.body}>
                {shareError}
              </Text>
            ) : null}
          </>
        ) : null}
        <ShellUiAction label="Done" onPress={onDone} />
      </View>
    </>
  )
}

export function InvalidBuyEntry() {
  return (
    <View className="flex-1 gap-4 bg-background px-4 py-3">
      <BuyHeader title="Review buy" />
      <Text className="text-foreground" style={typography.title}>
        This purchase link is invalid
      </Text>
      <Text className="text-muted" style={typography.body}>
        Open an asset in Explore or start a new save from your Jar.
      </Text>
      <Link href="/explore" className="min-h-12 py-3 text-foreground" style={typography.strong}>
        Open Explore
      </Link>
    </View>
  )
}
