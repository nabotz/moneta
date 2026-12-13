# Signed universal QA APK at cbe3ecb

On 12 December 2026 the owner approved one universal Android QA APK signed through Option B from clean main at cbe3ecb67e065bdd32d9cd979d8c09419ea28af0. The lead built and verified the APK locally. The archived artifact is outside Git.

| Check | Result |
| --- | --- |
| Archive | release-artifacts/cbe3ecb/moneta-cbe3ecb-universal.apk |
| Size | 164,100,181 bytes |
| APK SHA-256 | e7f81e2b837e5f12069da6a0bac6bda7aa68a04c853d131352ed09ed1c52994a |
| Signer | One APK Signature Scheme v2 signer |
| Public certificate SHA-256 | fa40eff8964b8b542794d0d739c2e3ed96c0c7976541f9c1ea822fc993eec636 |
| Package | app.moneta.own, versionCode 1, versionName 0.0.0 |
| ABI | arm64-v8a, armeabi-v7a, x86, x86_64 |
| ZIP alignment | Android build-tools 37.0.0 zipalign check passed at 16 KiB |
| Android widget | app.moneta.widget.MonetaWidgetProvider present in the signed manifest |
| JavaScript bundle | Production Moneta proxy URL present. Loopback ports absent. |
| Public identity | Production health and Digital Asset Links returned HTTP 200. The asset statement names the same package and release certificate. |

The final Gradle run reported BUILD SUCCESSFUL in 10m 9s. The build used the existing Android Studio JBR, Android SDK and CMake 3.31.6. Earlier attempts stopped before signing because the shell lacked Java configuration, AndroidX Lifecycle Service 2.9.3 was absent from the offline cache, and Ninja from CMake 3.22.1 hit the Windows path limit. The recovery fetched dependencies already declared for the build, selected the CMake version in the release runbook and rebuilt the JavaScript bundle with the production proxy URL. No tracked source changes or new app dependencies were needed.

The clean-install test uses the dedicated release AVD in a temporary disk overlay. Demo purchases simulate holdings and sign an authorization message in Fake Wallet. The artifact is a QA candidate. The final version, live Scan, funded Mainnet transactions and publication are separate steps.

## Clean-install result

The APK installed on the dedicated API 36 emulator. Two launch attempts and launcher widget placement reproduced a crash in AndroidX Startup. WorkManager could not reflectively construct its Room database. This candidate is blocked for submission. The launcher could place the widget, while the widget could not load data or open a save. Wallet and Scan checks could not start. [Device QA evidence](qa/README.md)

App R8 kept WorkDatabase_Impl as a class and stripped its public no-argument constructor. The targeted consumer keep rule is in f8f3054 on fix/t13-workmanager-startup. [Expo SDK 58 upstream report](https://github.com/expo/expo/issues/52173) · [Android R8 constructor rules](https://developer.android.com/topic/performance/app-optimization/full-mode)

## Fix verification

The app minify task passed without packaging or signing at f8f3054. Its effective R8 configuration contains the explicit constructor rule. R8 seeds lists WorkDatabase_Impl(), and direct inspection of the resulting classes.dex confirmed a public, executable no-argument WorkDatabase_Impl constructor. The replacement still needs an authorized APK install and cold launch to verify runtime behavior.

The debug APK under the generated Android directory was recreated for x86_64 after prebuild cleared the old output. The development emulator was left running only if already open. The QA emulator uses its separate temporary overlay.
