import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { selectionAsync } from 'expo-haptics'
import { NativeTabs } from 'expo-router/native-tabs'

import { useTheme } from '@/features/shell/data-access/use-theme'
import { typography } from '@/theme/typography'

export const unstable_settings = { anchor: '(scan)' }

const tabListeners = {
  tabPress: () => {
    void selectionAsync().catch(() => undefined)
  },
}

export default function TabsLayout() {
  const { backgroundColor, mutedColor, tintColor } = useTheme()

  return (
    <NativeTabs
      backBehavior="initialRoute"
      backgroundColor={backgroundColor}
      disableIndicator
      iconColor={{ default: mutedColor, selected: tintColor }}
      labelStyle={{
        default: { ...typography.caption, color: mutedColor },
        selected: { ...typography.caption, color: tintColor },
      }}
      labelVisibilityMode="labeled"
      rippleColor="transparent"
      tabBarRespectsIMEInsets
    >
      <NativeTabs.Trigger listeners={tabListeners} name="explore">
        <NativeTabs.Trigger.Label>Explore</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={<NativeTabs.Trigger.VectorIcon family={MaterialIcons} name="explore" />} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger listeners={tabListeners} name="(scan)">
        <NativeTabs.Trigger.Label>Scan</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={<NativeTabs.Trigger.VectorIcon family={MaterialIcons} name="crop-free" />} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger listeners={tabListeners} name="jar">
        <NativeTabs.Trigger.Label>Jar</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={require('@/assets/images/jar-tab.png')} renderingMode="template" />
      </NativeTabs.Trigger>
    </NativeTabs>
  )
}
