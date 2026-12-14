import { Stack } from 'expo-router'

import { useTheme } from '@/features/shell/data-access/use-theme'

export default function ScanLayout() {
  const { backgroundColor } = useTheme()
  // Paint the theme background behind every screen so transitions never reveal the default light surface.
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor } }} />
}
