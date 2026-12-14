import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useState } from 'react'
import { Keyboard, Text, TextInput, useWindowDimensions, View } from 'react-native'
import { useCSSVariable } from 'uniwind'
import { Attribution } from '@/features/api/ui/attribution'
import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import { formatSignedWeekChange } from '@/features/explore/util/format'
import {
  Note,
  PreferenceFrame,
  PreferenceHeading,
  PreferenceModal,
  PreferencePress,
} from '@/features/settings/preferences'
import { typography } from '@/theme/typography'
import type { JarUiAssetOption } from './jar-ui-types'

export function JarAssetPicker({
  options,
  onSelect,
  simulated,
}: {
  options: JarUiAssetOption[]
  onSelect(id: string): void
  simulated: boolean
}) {
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const { width, fontScale } = useWindowDimensions()
  const stacked = width / fontScale < 315
  const muted = useCSSVariable('--moneta-secondary') as string
  const query = search.trim().toLowerCase()
  const matches = options.filter(({ name, symbol }) => (name + ' ' + symbol).toLowerCase().includes(query))
  function close() {
    Keyboard.dismiss()
    setOpen(false)
    setSearch('')
  }
  const hint = 'Search companies and funds'
  const icon = <MaterialIcons name="search" size={21} color={muted} accessible={false} />
  return (
    <>
      <PreferenceHeading>Add a company</PreferenceHeading>
      <PreferencePress
        accessibilityLabel={hint}
        className="min-h-[50px] flex-row items-center gap-2 rounded-[22px] bg-moneta-panel px-4 py-2 active:bg-moneta-elevated"
        onPress={() => {
          Keyboard.dismiss()
          setOpen(true)
        }}
      >
        {icon}
        <View className="flex-1">
          <Note>{hint}</Note>
        </View>
      </PreferencePress>
      {open ? (
        <PreferenceModal onBack={close}>
          <PreferenceFrame title="Add a company" onBack={close}>
            <View className="min-h-[50px] flex-row items-center gap-2 rounded-[22px] bg-moneta-panel px-4">
              {icon}
              <TextInput
                accessibilityLabel={hint}
                className="flex-1 text-foreground"
                style={typography.body}
                placeholderTextColor={muted}
                placeholder={stacked ? 'Search' : hint}
                value={search}
                onChangeText={setSearch}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            {matches.map((item) => (
              <PreferencePress
                key={item.assetId}
                accessibilityHint="Adds this company to your draft"
                className="min-h-16 justify-center rounded-2xl py-2 active:bg-default"
                onPress={() => {
                  close()
                  onSelect(item.assetId)
                }}
              >
                <View className={stacked ? 'gap-1' : 'flex-row items-center gap-3'}>
                  <View className={'flex-row items-center gap-3 ' + (stacked ? '' : 'flex-1')}>
                    <ExploreUiCompanyMark size={40} logoPath={item.logoPath} symbol={item.symbol} />
                    <View className="flex-1">
                      <Text className="text-foreground" style={typography.ticker}>
                        {item.name}
                      </Text>
                      <Note>{item.symbol}</Note>
                    </View>
                  </View>
                  <View className={stacked ? 'flex-row flex-wrap justify-between gap-2' : 'items-end'}>
                    <Text className="text-foreground" style={[typography.ticker, typography.amount]}>
                      {item.priceLabel ?? 'Unavailable'}
                    </Text>
                    {item.change7d != null ? (
                      <Text
                        className={item.change7d < 0 ? 'text-moneta-down' : 'text-moneta-up'}
                        style={[typography.label, typography.amount]}
                      >
                        {formatSignedWeekChange(item.change7d)}
                      </Text>
                    ) : null}
                  </View>
                </View>
                {item.leveraged ? <Note>Leveraged ETF. Gains and losses are multiplied.</Note> : null}
              </PreferencePress>
            ))}
            {!matches.length ? (
              <View className="py-4">
                <Note>No matching companies.</Note>
              </View>
            ) : null}
            {simulated ? <Note>Demo</Note> : null}
            <Attribution />
          </PreferenceFrame>
        </PreferenceModal>
      ) : null}
    </>
  )
}
