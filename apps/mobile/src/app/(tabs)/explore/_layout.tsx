import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { Link, Stack } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

import { useTheme } from '@/features/shell/data-access/use-theme'
import { typography } from '@/theme/typography'

/**
 * The Explore stack: the list plus one detail route. The native header keeps the platform back
 * affordance, and the title is set per-route so the hardware back gesture and the header agree.
 */
export default function ExploreLayout() {
  const { backgroundColor, navigationHeaderOptions, tintColor } = useTheme()

  return (
    <Stack screenOptions={{ ...navigationHeaderOptions, contentStyle: { backgroundColor } }}>
      <Stack.Screen
        name="index"
        options={{
          headerRight: () => (
            <Link asChild href="/settings">
              <Pressable
                accessibilityLabel="Settings"
                accessibilityRole="button"
                className="size-12 items-center justify-center"
              >
                <MaterialIcons color={tintColor} name="settings" size={24} />
              </Pressable>
            </Link>
          ),
          headerTitle: 'Explore',
          title: 'Explore',
        }}
      />
      <Stack.Screen
        name="[assetId]"
        options={{
          headerBackTitle: 'Explore',
          headerTitle: () => (
            <View className="flex-row items-center gap-2">
              <Text className="text-foreground" style={typography.title}>
                Asset
              </Text>
            </View>
          ),
          title: 'Asset',
        }}
      />
    </Stack>
  )
}
