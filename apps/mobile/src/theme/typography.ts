import { StyleSheet } from 'react-native'

// React Native uses Roboto by default on Android.
export const typography = StyleSheet.create({
  hero: { fontSize: 48, lineHeight: 52, fontWeight: '500', letterSpacing: -1 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '500' },
  body: { fontSize: 16, lineHeight: 24 },
  strong: { fontSize: 16, lineHeight: 24, fontWeight: '500' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.1 },
  caption: { fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  tag: { fontSize: 12, lineHeight: 16, fontWeight: '500', letterSpacing: 0.3 },
  amount: { fontVariant: ['tabular-nums'] },
})
