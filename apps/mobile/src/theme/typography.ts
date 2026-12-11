import { StyleSheet } from 'react-native'

export const appFontFamily = 'Geist'

export const typography = StyleSheet.create({
  hero: { fontFamily: appFontFamily, fontSize: 40, lineHeight: 44, fontWeight: '600', letterSpacing: -1.2 },
  screenTitle: { fontFamily: appFontFamily, fontSize: 28, lineHeight: 34, fontWeight: '600', letterSpacing: -0.5 },
  title: { fontFamily: appFontFamily, fontSize: 20, lineHeight: 26, fontWeight: '600' },
  body: { fontFamily: appFontFamily, fontSize: 15, lineHeight: 22, fontWeight: '400' },
  strong: { fontFamily: appFontFamily, fontSize: 15, lineHeight: 22, fontWeight: '500' },
  label: { fontFamily: appFontFamily, fontSize: 13, lineHeight: 18, fontWeight: '500' },
  caption: { fontFamily: appFontFamily, fontSize: 12, lineHeight: 16, fontWeight: '400' },
  tag: { fontFamily: appFontFamily, fontSize: 12, lineHeight: 16, fontWeight: '500' },
  amount: { fontVariant: ['tabular-nums'] },
})
