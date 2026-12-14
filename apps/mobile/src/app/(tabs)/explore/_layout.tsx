import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { Link, Stack, useRouter } from 'expo-router'
import { Pressable, View } from 'react-native'

import { DiscoveryTool } from '@/features/explore/ui/discovery-controls'
import { useTheme } from '@/features/shell/data-access/use-theme'

export default function ExploreLayout() {
  const router = useRouter()
  const { backgroundColor, navigationHeaderOptions, tintColor } = useTheme()

  return (
    <Stack screenOptions={{ ...navigationHeaderOptions, contentStyle: { backgroundColor } }}>
      <Stack.Screen
        name="index"
        options={{
          headerRight: () => (
            <View className="flex-row items-center">
              <DiscoveryTool name="search" label="Search companies" onPress={() => router.push('/explore/search')} />
              <Link asChild href="/settings">
                <Pressable
                  accessibilityLabel="Settings"
                  accessibilityRole="button"
                  className="size-12 items-center justify-center"
                >
                  <MaterialIcons color={tintColor} name="settings" size={24} />
                </Pressable>
              </Link>
            </View>
          ),
          headerTitle: 'Explore',
          title: 'Explore',
        }}
      />
      <Stack.Screen name="search" options={{ headerShown: false, animation: 'none' }} />
    </Stack>
  )
}
