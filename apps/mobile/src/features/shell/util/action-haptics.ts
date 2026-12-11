import { AndroidHaptics, ImpactFeedbackStyle, impactAsync, performAndroidHapticsAsync } from 'expo-haptics'
import { Platform } from 'react-native'

export function playActionHaptic(action: 'shutter' | 'confirm') {
  if (Platform.OS === 'android') {
    const feedback = action === 'shutter' ? AndroidHaptics.Virtual_Key : AndroidHaptics.Confirm
    void performAndroidHapticsAsync(feedback).catch(() => undefined)
  } else if (Platform.OS === 'ios') {
    const feedback = action === 'shutter' ? ImpactFeedbackStyle.Medium : ImpactFeedbackStyle.Light
    void impactAsync(feedback).catch(() => undefined)
  }
}
