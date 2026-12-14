import { Image, Text, View } from 'react-native'
import { DiscoveryButton, DiscoveryTool } from '@/features/explore/ui/discovery-controls'
import { typography } from '@/theme/typography'
import { useRouter } from 'expo-router'

export function ScanPhotoHeader({ title, retake }: { title: string; retake: () => void }) {
  const router = useRouter()
  return (
    <View className="mb-3 flex-row items-center gap-2" style={{ minHeight: 58 }} accessibilityLabel={`${title} screen`}>
      <Image
        accessible={false}
        source={require('@/assets/images/icon.png')}
        style={{ width: 32, height: 32, borderRadius: 11 }}
      />
      <Text
        accessibilityRole="header"
        className="flex-1 text-foreground"
        style={[typography.title, { letterSpacing: -0.65 }]}
      >
        moneta
      </Text>
      <DiscoveryButton label="Retake photo" onPress={retake}>
        <Text className="text-foreground" style={typography.label}>
          Retake
        </Text>
      </DiscoveryButton>
      <DiscoveryTool name="settings" label="Settings" onPress={() => router.push('/settings')} />
    </View>
  )
}
