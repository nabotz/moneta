import { createMMKV } from 'react-native-mmkv'

const storage = createMMKV({ id: 'moneta-wallet' })
const INTRO_SEEN_KEY = 'intro-seen-v1'

export function hasSeenIntroduction() {
  return storage.getBoolean(INTRO_SEEN_KEY) === true
}

export function markIntroductionSeen() {
  storage.set(INTRO_SEEN_KEY, true)
}
