import type { ScanResult } from '@moneta/shared'
import { Button } from 'heroui-native/button'
import { useState } from 'react'
import { Text, View } from 'react-native'

import { getSampleScan } from '@/features/api/data-access/moneta-api'
import { Attribution } from '@/features/api/ui/attribution'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { typography } from '@/theme/typography'

export function ScanFeatureEntry() {
  const [lastScan, setLastScan] = useState<ScanResult>()

  return (
    <ShellUiPage contentContainerClassName="py-4">
      <Button size="lg" className="min-h-12 rounded-xl" onPress={() => setLastScan(getSampleScan())}>
        Show sample scan
      </Button>
      {lastScan ? (
        <View className="gap-3">
          <Text className="text-foreground" style={typography.title}>
            Sample companies
          </Text>
          {lastScan.companies.map((company) => (
            <View key={company.assetId} className="gap-1 border-b border-border py-3">
              <View className="flex-row flex-wrap items-baseline justify-between gap-2">
                <Text className="text-foreground" style={typography.strong}>
                  {company.name}
                </Text>
                <Text className="text-muted" style={typography.tag}>
                  {company.symbol}
                </Text>
              </View>
              <Text className="text-muted" style={typography.body}>
                {company.why}
              </Text>
            </View>
          ))}
          <Attribution />
        </View>
      ) : null}
    </ShellUiPage>
  )
}
