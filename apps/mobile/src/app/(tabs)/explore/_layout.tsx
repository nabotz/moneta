import { Stack } from 'expo-router'
import { ShellUiScreen } from '@/features/shell/ui/shell-ui-motion'
import { useTheme } from '@/features/shell/data-access/use-theme'

export default function ExploreLayout() {
  const { backgroundColor, navigationHeaderOptions } = useTheme()

  return (
    <Stack
      screenLayout={({ children }) => <ShellUiScreen>{children}</ShellUiScreen>}
      screenOptions={{ ...navigationHeaderOptions, animation: 'none', contentStyle: { backgroundColor } }}
    >
      <Stack.Screen name="index" options={{ headerShown: false, title: 'Explore' }} />
      <Stack.Screen
        name="[assetId]"
        options={{
          headerBackTitle: 'Explore',
          title: 'Asset',
        }}
      />
    </Stack>
  )
}
