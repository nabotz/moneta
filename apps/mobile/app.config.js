const { AndroidConfig, withAndroidStyles } = require('expo/config-plugins')
const withMwaAndroidOverlay = require('./android-mwa/with-mwa-android-overlay')

module.exports = ({ config }) =>
  withAndroidStyles(withMwaAndroidOverlay(config), (mod) => {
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
