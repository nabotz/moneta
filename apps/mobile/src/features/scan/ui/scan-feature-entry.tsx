import type { ScanResult } from '@moneta/shared'
import { Button } from 'heroui-native/button'
import { useState } from 'react'
import { Text, View } from 'react-native'

import { getSampleScan } from '@/features/api/data-access/moneta-api'
import { Attribution } from '@/features/api/ui/attribution'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'

export function ScanFeatureEntry() {
  const [lastScan, setLastScan] = useState<ScanResult>()

  return (
    <ShellUiPage contentContainerClassName="py-4">
      <Button size="lg" className="h-16" onPress={() => setLastScan(getSampleScan())}>
        Scan
      </Button>
      {lastScan ? (
        <View className="gap-4">
          <Text className="text-xl font-semibold text-neutral-900 dark:text-white">Last scan (sample)</Text>
          {lastScan.companies.map((company) => (
            <View key={company.assetId} className="gap-1">
              <Text className="text-base font-semibold text-neutral-900 dark:text-white">
                {company.symbol} · {company.name}
              </Text>
              <Text className="text-neutral-600 dark:text-neutral-300">{company.why}</Text>
            </View>
          ))}
          <Attribution />
        </View>
      ) : (
        <Text className="text-neutral-600 dark:text-neutral-300">Tap Scan to see a sample result.</Text>
      )}
    </ShellUiPage>
  )
}
