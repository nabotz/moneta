const { AndroidConfig, withAndroidManifest, withAndroidStyles } = require('expo/config-plugins')
const withMwaAndroidOverlay = require('./android-mwa/with-mwa-android-overlay')

module.exports = ({ config }) => {
  const android = withAndroidManifest(withMwaAndroidOverlay(config), (mod) => {
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(mod.modResults)
    const changes = (activity.$['android:configChanges'] ?? '').split('|').filter(Boolean)
    // Keep the link listener and navigator mounted together during Android text-size changes.
    activity.$['android:configChanges'] = [...new Set([...changes, 'fontScale'])].join('|')
    return mod
  })
  return withAndroidStyles(android, (mod) => {
    const { assignStylesValue, getAppThemeGroup } = AndroidConfig.Styles
    // React Native's edge-to-edge setup reads this theme attribute on Android 10 and later.
    for (const name of ['android:enforceNavigationBarContrast', 'android:windowLightNavigationBar']) {
      mod.modResults = assignStylesValue(mod.modResults, {
        add: true,
        name,
        parent: getAppThemeGroup(),
        value: 'false',
      })
    }
    return mod
  })
}
