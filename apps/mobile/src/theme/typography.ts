import { StyleSheet } from 'react-native'

export const appFontFamily = 'Geist'

export const typography = StyleSheet.create({
  bar: { fontFamily: appFontFamily, fontSize: 18, lineHeight: 24, fontWeight: '600', letterSpacing: -0.25 },
  pageTitle: { fontFamily: appFontFamily, fontSize: 26, lineHeight: 34, fontWeight: '600', letterSpacing: -0.9 },
  button: { fontFamily: appFontFamily, fontSize: 16, lineHeight: 22, fontWeight: '600', letterSpacing: -0.25 },
  compact: { fontFamily: appFontFamily, fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: -0.2 },
  balance: { fontFamily: appFontFamily, fontSize: 48, lineHeight: 56, fontWeight: '600', letterSpacing: -2.35 },
  reviewAmount: { fontFamily: appFontFamily, fontSize: 56, lineHeight: 66, fontWeight: '600', letterSpacing: -2.4 },
  quote: { fontFamily: appFontFamily, fontSize: 23, lineHeight: 29, fontWeight: '600', letterSpacing: -0.85 },
  section: { fontFamily: appFontFamily, fontSize: 17, lineHeight: 24, fontWeight: '600', letterSpacing: -0.3 },
  ticker: { fontFamily: appFontFamily, fontSize: 16, lineHeight: 22, fontWeight: '600', letterSpacing: -0.25 },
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
