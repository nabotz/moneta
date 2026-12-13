const { existsSync } = require('node:fs')
const { join } = require('node:path')
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins')
const getDevClientScheme = require('expo-dev-client/getDefaultScheme')

module.exports = (config) => {
  const scheme = getDevClientScheme(config)
  // Clean up generated projects that still have the scheme from an earlier prebuild.
  config = withAndroidManifest(config, (mod) => {
    mod.modResults = AndroidConfig.Scheme.removeScheme(scheme, mod.modResults)
    return mod
  })

  return withDangerousMod(config, [
    'android',
    async (mod) => {
      const { readAndroidManifestAsync, writeAndroidManifestAsync } = AndroidConfig.Manifest
      for (const buildType of ['debug', 'debugOptimized']) {
        const path = join(mod.modRequest.platformProjectRoot, 'app', 'src', buildType, 'AndroidManifest.xml')
        // Templates without this build type have no overlay to extend.
        if (!existsSync(path)) continue
        const manifest = await readAndroidManifestAsync(path)
        const [application] = (manifest.manifest.application ??= [{ $: {} }])
        const activities = (application.activity ??= [])
        let mainActivity = activities.find((activity) => activity.$['android:name'] === '.MainActivity')
        if (!mainActivity) {
          mainActivity = { $: { 'android:name': '.MainActivity' } }
          activities.push(mainActivity)
        }
        const filters = (mainActivity['intent-filter'] ??= [])
        if (filters.some((filter) => filter.data?.some((data) => data.$['android:scheme'] === scheme))) continue
        filters.push({
          action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
          category: [
            { $: { 'android:name': 'android.intent.category.DEFAULT' } },
            { $: { 'android:name': 'android.intent.category.BROWSABLE' } },
          ],
          data: [{ $: { 'android:scheme': scheme } }],
        })
        await writeAndroidManifestAsync(path, manifest)
      }
      return mod
    },
  ])
}
