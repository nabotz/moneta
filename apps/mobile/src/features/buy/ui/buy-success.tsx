import type { CatalogItem } from '@moneta/shared'
import { useEffect, useState } from 'react'
import { Image, Text, View } from 'react-native'
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated'
import Svg, { Circle, G, Defs, RadialGradient, Stop } from 'react-native-svg'
import { useCSSVariable } from 'uniwind'

import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import { useJar } from '@/features/jar/data-access/use-jar'
import { holdingsView } from '@/features/jar/ui/jar-ui-live-model'
import { allocationRing, RING_CIRCUMFERENCE, RING_RADIUS, type RingArc } from '@/features/jar/util/jar-ring'
import { ease, WalletAction } from '@/features/wallet/ui/wallet-action'
import { companyMarks } from '@/features/wallet/ui/welcome'
import { typography } from '@/theme/typography'
import { useBuyReceipts, type BuyReceipt } from '../data-access/buy-receipts'
import { formatQuantity } from '../util/buy-values'
import { ApprovalFrame } from './approval-return'
import { formatUsd } from './buy-ui'

const AnimatedCircle = Animated.createAnimatedComponent(Circle)

export function PurchasedMark({ asset, receipt, size }: { asset?: CatalogItem; receipt: BuyReceipt; size: number }) {
  const symbol = asset?.symbol ?? receipt.assetId
  const source = Object.hasOwn(companyMarks, symbol) ? companyMarks[symbol] : undefined
  return source ? (
    <Image accessible={false} source={source} style={{ width: size, height: size, borderRadius: size / 2 }} />
  ) : (
    <ExploreUiCompanyMark symbol={symbol} logoPath={asset?.logoPath} size={size} />
  )
}

function ConfirmationArc({
  arc,
  rounded,
  progress,
  index,
}: {
  arc: RingArc
  rounded: boolean
  progress: SharedValue<number>
  index: number
}) {
  const props = useAnimatedProps(() => ({ strokeDashoffset: arc.length * (1 - progress.value) }))
  return (
    <G rotation={-90 - (arc.offset * 360) / RING_CIRCUMFERENCE} origin="130,130">
      <AnimatedCircle
        cx={130}
        cy={130}
        r={RING_RADIUS}
        stroke={'url(#shade' + index + ')'}
        strokeWidth={21}
        strokeLinecap={rounded ? 'round' : 'butt'}
        strokeDasharray={[arc.length, RING_CIRCUMFERENCE]}
        animatedProps={props}
      />
    </G>
  )
}

function ConfirmationRing({
  receipt,
  opening,
  onJar,
  replay,
}: {
  receipt: BuyReceipt
  opening: boolean
  onJar: () => void
  replay: boolean
}) {
  const receipts = useBuyReceipts(receipt.walletAddress, receipt.mode)
  const jar = useJar({
    mode: receipt.mode,
    walletAddress: receipt.walletAddress,
    receipts,
    observeOnly: true,
    clockEnabled: false,
  })
  const holdings = holdingsView(jar.demoPortfolio ?? jar.valuation)
  const [lightness, track] = useCSSVariable(['--moneta-ring-lightness', '--moneta-elevated']) as [number, string]
  const slices =
    holdings.state === 'ready' ? holdings.items.map((item) => ({ assetId: item.assetId, weight: item.valueCents })) : []
  const { arcs, rounded } = allocationRing(slices, Number(lightness) || 0.74)
  const reduced = useReducedMotion()
  const progress = useSharedValue(reduced || !replay ? 1 : 0)
  const grow = useSharedValue(0)
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1 + grow.value * (260 / 118 - 1) }] }))
  const ready = arcs.length > 0
  useEffect(() => {
    if (ready) progress.set(reduced || !replay ? 1 : withTiming(1, { duration: 380, easing: ease }))
    return () => cancelAnimation(progress)
  }, [ready, progress, reduced, replay])
  useEffect(() => {
    if (!opening) return
    grow.set(
      withTiming(1, { duration: 320, easing: ease }, (finished) => {
        if (finished) runOnJS(onJar)()
      }),
    )
    return () => cancelAnimation(grow)
  }, [opening, grow, onJar])
  return (
    <Animated.View style={[{ position: 'absolute' }, style]}>
      <Svg width={118} height={118} viewBox="0 0 260 260">
        <Defs>
          {arcs.map(({ assetId, color }, index) => (
            <RadialGradient key={assetId} id={'shade' + index} cx="50%" cy="50%" r="50%">
              <Stop offset="87%" stopColor={color} stopOpacity={0.66} />
              <Stop offset="94%" stopColor={color} stopOpacity={0.93} />
              <Stop offset="100%" stopColor={color} />
            </RadialGradient>
          ))}
        </Defs>
        <G fill="none">
          {ready ? (
            arcs.map((arc, index) => (
              <ConfirmationArc key={arc.assetId} arc={arc} rounded={rounded} index={index} progress={progress} />
            ))
          ) : (
            <Circle cx={130} cy={130} r={RING_RADIUS} stroke={track} strokeWidth={21} />
          )}
        </G>
      </Svg>
    </Animated.View>
  )
}

export function BuySuccess({
  asset,
  receipt,
  onJar,
  onReceipt,
  replay,
}: {
  asset?: CatalogItem
  receipt: BuyReceipt
  onJar: () => void
  onReceipt: () => void
  replay: boolean
}) {
  const demo = receipt.mode === 'demo'
  const reduced = useReducedMotion()
  const [opening, setOpening] = useState(false)
  const appear = useSharedValue(reduced || !replay ? 1 : 0)
  useEffect(() => {
    appear.set(reduced || !replay ? 1 : withTiming(1, { duration: 240, easing: ease }))
    return () => cancelAnimation(appear)
  }, [appear, reduced, replay])
  const style = useAnimatedStyle(() => ({
    opacity: 0.2 + appear.value * 0.8,
    transform: [{ scale: 0.91 + appear.value * 0.09 }],
  }))
  const amount = formatUsd(receipt.spentCents / 100)
  return (
    <ApprovalFrame
      opening={opening}
      back={!replay}
      title={demo ? 'Demo buy confirmed' : 'Buy confirmed'}
      attributed
      art={
        <Animated.View style={[{ width: 118, height: 118 }, style]} className="items-center justify-center">
          <ConfirmationRing receipt={receipt} opening={opening} onJar={onJar} replay={replay} />
          <PurchasedMark receipt={receipt} asset={asset} size={72} />
        </Animated.View>
      }
      footer={
        <>
          <WalletAction label="View Jar" disabled={opening} onPress={() => (reduced ? onJar() : setOpening(true))} />
          <WalletAction secondary label="View receipt" disabled={opening} onPress={onReceipt} />
        </>
      }
    >
      <View className="items-center" style={{ opacity: opening ? 0 : 1 }}>
        <Text
          className="text-center text-foreground"
          style={[
            typography.screenTitle,
            typography.amount,
            { marginTop: 32, marginBottom: 4, fontSize: 27, letterSpacing: -0.85 },
          ]}
        >
          {formatQuantity(receipt.quantityUi, 8)}
        </Text>
        <Text className="text-center text-foreground" style={[typography.ticker, { fontSize: 14 }]}>
          {demo ? 'Simulated ' : ''}
          {asset?.name ?? receipt.assetId} tokens
        </Text>
        <Text
          className="text-center text-moneta-secondary"
          style={[typography.body, { fontSize: 14, lineHeight: 21, marginTop: 10, marginBottom: 16 }]}
        >
          {demo ? 'You saved ' + amount + ' in Demo. No funds moved.' : 'You spent ' + amount + ' USDC on Mainnet.'}
        </Text>
      </View>
    </ApprovalFrame>
  )
}
