import type { CatalogItem } from '@moneta/shared'
import { address } from '@solana/kit'
import { Stack, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { BackHandler, Pressable, ScrollView, Share, Text, useWindowDimensions, View } from 'react-native'
import Animated, { useReducedMotion } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg'

import { Attribution } from '@/features/api/ui/attribution'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { useGetPrimarySkrDomain } from '@/features/wallet/data-access/use-get-primary-skr-domain'
import { useHasSeekerGenesisToken } from '@/features/wallet/data-access/use-has-seeker-genesis-token'
import { useMonetaWallet } from '@/features/wallet/data-access/use-moneta-wallet'
import { enterBody, enterFooter, WalletAction } from '@/features/wallet/ui/wallet-action'
import { typography } from '@/theme/typography'
import type { BuyReceipt } from '../data-access/buy-receipts'
import { formatSkrPrice } from '../util/buy-values'
import { formatSkrTime } from '../util/demo-skr-payment'
import { PurchasedMark } from './buy-success'
import { formatUsd } from './buy-ui'

const paths = {
  Back: 'M20 12H4m7-7-7 7 7 7',
  Close: 'M6 6l12 12M6 18 18 6',
  'Share receipt':
    'M8 11l8-5M8 13l8 5M8 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M21 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M21 19a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
}
export function ReceiptTool({ label, onPress }: { label: keyof typeof paths; onPress: () => void }) {
  const { isLight, foregroundColor } = useTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      className="h-11 w-11 items-center justify-center active:opacity-60"
      onPress={onPress}
    >
      <Svg width={36} height={36} viewBox="0 0 36 36">
        <Defs>
          <LinearGradient id="lighting" x1="0%" y1="0%" x2="84%" y2="65%">
            <Stop offset="0%" stopColor={isLight ? '#f4f4f5' : '#252629'} />
            <Stop offset="100%" stopColor={isLight ? '#e9e9ec' : '#191a1c'} />
          </LinearGradient>
        </Defs>
        <Circle cx={18} cy={18} r={18} fill="url(#lighting)" />
        <Path
          d={paths[label]}
          transform="translate(8.5 8.5) scale(0.792)"
          fill="none"
          stroke={foregroundColor}
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  const { fontScale, width } = useWindowDimensions()
  const stacked = fontScale > 1.3 || width < 360 || value.length > 32
  return (
    <View
      className={stacked ? 'gap-1 py-2' : 'flex-row items-center justify-between gap-3 py-1'}
      style={{ minHeight: 43 }}
    >
      <Text className="text-moneta-secondary" style={[typography.body, { fontSize: 14 }]}>
        {label}
      </Text>
      <Text
        selectable
        className={stacked ? 'text-foreground' : 'flex-1 text-right text-foreground'}
        style={[typography.ticker, typography.amount, { fontSize: 14, lineHeight: 20 }]}
      >
        {value}
      </Text>
    </View>
  )
}

function Section({ title }: { title: string }) {
  return (
    <View className="mt-2.5 min-h-11 justify-center">
      <Text accessibilityRole="header" className="text-foreground" style={typography.section}>
        {title}
      </Text>
    </View>
  )
}

export function Receipt({
  receipt,
  asset,
  onBack,
  onDone,
  onJar,
  onExplorer,
  linkError,
}: {
  receipt: BuyReceipt
  asset?: CatalogItem
  onBack?: () => void
  onDone: () => void
  onJar: () => void
  onExplorer: () => void
  linkError?: string
}) {
  const { top, bottom } = useSafeAreaInsets()
  const reduced = useReducedMotion()
  const demo = receipt.mode === 'demo'
  const message = receipt.proof?.kind === 'wallet-message'
  const skr = demo ? receipt.skrPayment : undefined
  const cost = formatUsd(receipt.spentCents / 100)
  const assetName = asset?.name ?? receipt.assetId
  const owner = address(receipt.walletAddress)
  const { account } = useMonetaWallet()
  const { data: domain } = useGetPrimarySkrDomain(owner)
  const genesis = useHasSeekerGenesisToken(owner)
  const verified = account?.address === owner && genesis.isSuccess && genesis.data === true
  const [shareError, setShareError] = useState(false)
  function share() {
    if (!verified) return
    setShareError(false)
    void Share.share({
      message: `Moneta receipt\n${demo ? 'Simulated Demo buy' : 'Real Mainnet buy'} of ${assetName}.\nSeeker verified`,
    }).catch(() => setShareError(true))
  }
  useFocusEffect(
    useCallback(() => {
      if (!onBack) return
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        onBack()
        return true
      })
      return () => sub.remove()
    }, [onBack]),
  )

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: top, paddingBottom: bottom }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Animated.View className="flex-1" entering={reduced ? undefined : enterBody}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 8 }}>
          <View className="mb-3 flex-row items-center" style={{ minHeight: 58, marginHorizontal: -4 }}>
            <ReceiptTool label="Back" onPress={onBack ?? onDone} />
            <Text
              accessibilityRole="header"
              className="flex-1 text-center text-foreground"
              style={[typography.section, { fontSize: 18 }]}
            >
              {demo ? 'Demo receipt' : 'Receipt'}
            </Text>
            {verified && skr ? <ReceiptTool label="Share receipt" onPress={share} /> : <View className="w-11" />}
          </View>
          {skr ? (
            <View className="mt-1 items-center">
              <Text className="text-center text-foreground" style={typography.strong}>
                {assetName}
              </Text>
              <Text className="mb-2 text-center text-moneta-secondary" style={typography.label}>
                Simulated buy
              </Text>
              <PurchasedMark asset={asset} receipt={receipt} size={50} />
            </View>
          ) : (
            <View className="min-h-11 flex-row items-center gap-2">
              <Text className="flex-1 text-foreground" style={typography.section}>
                {assetName}
              </Text>
              <PurchasedMark asset={asset} receipt={receipt} size={40} />
            </View>
          )}
          <Text
            selectable
            className="text-center text-foreground"
            style={[
              typography.screenTitle,
              typography.amount,
              { fontSize: 27, letterSpacing: -0.85, marginTop: 5, marginBottom: 16 },
            ]}
          >
            {receipt.quantityUi}
            {asset ? ' ' + asset.symbol : ''}
          </Text>
          {skr ? (
            <>
              <Section title="Payment" />
              <View className="rounded-2xl bg-moneta-panel px-3.5">
                <Row label="Paid in SKR" value={skr.amount} />
                <Row label="USD equivalent" value={cost} />
                <Row label="Price per SKR" value={formatSkrPrice(skr.priceUsd).replace(' per SKR', '')} />
                <Row label="Price time" value={formatSkrTime(skr.updatedAt)} />
              </View>
              <Section title="Wallet message" />
            </>
          ) : null}
          <View className="rounded-2xl bg-moneta-panel px-3.5">
            {!skr ? (
              <>
                <Row label={demo ? 'Simulated payment' : 'Payment'} value={cost + ' USDC'} />
                <Row
                  label={demo ? 'Token price' : 'Price paid per token'}
                  value={formatUsd(receipt.spentCents / 100 / Number(receipt.quantityUi))}
                />
              </>
            ) : null}
            {skr ? <Row label="Network" value="Demo" /> : null}
            <Row label="Wallet" value={domain || receipt.walletAddress} />
            {!skr ? (
              <Row label="Network" value={message ? 'Demo' : demo ? 'Demo on devnet' : 'Solana mainnet'} />
            ) : null}
            <Row
              label={message ? 'Signed' : 'Finalized'}
              value={new Date(receipt.confirmedAt).toLocaleString('en-US')}
            />
            <Row label={message ? 'Wallet message signature' : 'Signature'} value={receipt.signature} />
          </View>
          {verified ? (
            <Text className="mt-2 self-center rounded-md bg-default px-2 py-1 text-foreground" style={typography.label}>
              Seeker verified
            </Text>
          ) : null}
          <View className="self-center">
            <Attribution />
          </View>
          {!message ? <WalletAction secondary label="View on Solana Explorer" onPress={onExplorer} /> : null}
          {linkError ? (
            <Text accessibilityLiveRegion="polite" className="text-muted" style={typography.body}>
              {linkError}
            </Text>
          ) : null}
          {shareError ? (
            <Text accessibilityLiveRegion="polite" className="text-muted" style={typography.body}>
              Could not open the share sheet. Tap Share receipt to try again.
            </Text>
          ) : null}
        </ScrollView>
      </Animated.View>
      <Animated.View entering={reduced ? undefined : enterFooter} className="gap-1 px-5 pb-1 pt-2">
        <WalletAction label="View Jar" onPress={onJar} />
        {verified && !skr ? (
          <WalletAction secondary label="Share receipt" onPress={share} />
        ) : (
          <WalletAction secondary label="Done" onPress={onDone} />
        )}
      </Animated.View>
    </View>
  )
}
