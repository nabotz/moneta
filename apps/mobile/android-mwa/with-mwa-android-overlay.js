const { withProjectBuildGradle } = require('expo/config-plugins')

const applyOverlay = "apply from: rootProject.file('../android-mwa/overlay.gradle')"

module.exports = (config) =>
  withProjectBuildGradle(config, (config) => {
    if (config.modResults.language !== 'groovy') {
      throw new Error('The Moneta MWA source overlay requires a Groovy Android build.gradle.')
    }
    if (!config.modResults.contents.split(/\r?\n/).includes(applyOverlay)) {
      config.modResults.contents += `\n${applyOverlay}\n`
    }
    return config
  })
