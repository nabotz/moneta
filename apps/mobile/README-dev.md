# Moneta Android development

## Windows setup

Install Node.js 24 and Android Studio. From the repository root, run `npm install` to link the workspaces. If an existing installation is incomplete, `npm ci` reconstructs it from the lockfile.

Use Android Studio's SDK Manager or install the [Android command-line tools](https://developer.android.com/studio#command-line-tools-only) under `%LOCALAPPDATA%\Android\Sdk\cmdline-tools\latest`. In PowerShell, point Gradle and Expo to the toolchain for the current shell.

```powershell
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\emulator;$env:Path"
$env:EXPO_NO_DOTENV = '1'
java -version
```

Install Platform-Tools, Android SDK Platform 37.0, Build-Tools 37.0.0, NDK 27.1.12297006 and CMake 3.22.1. The command-line tools installer used for T1 was `commandlinetools-win-17093898_latest.zip`. Gradle also installed Build-Tools 36.0.0 for a native module.

```powershell
$androidCli = "$env:ANDROID_HOME\cmdline-tools\latest\bin\android.exe"
& $androidCli --no-metrics sdk install 'platforms/android-37.0'
& $androidCli --no-metrics sdk install platform-tools 'build-tools/37.0.0' 'ndk/27.1.12297006' 'cmake/3.22.1' emulator
& $androidCli --no-metrics sdk install 'system-images/android-36/default/x86_64'
```

Android Studio's bundled JBR reported Java 25.0.4.1 and launched Gradle 9.4.1. The React Native Gradle plugin requires a Java 17 compiler. Gradle provisioned it automatically on this machine. If automatic provisioning fails, install JDK 17, for example with `winget install Microsoft.OpenJDK.17`, and set `JAVA_HOME` to that JDK. [Expo SDK 58 build environment](https://docs.expo.dev/build-reference/infrastructure/#android-server-images)

The default CMake 3.22.1 package ships Ninja 1.10.2. In this Orca worktree, the long generated paths for Worklets and Nitro Modules caused Ninja `mkdir` failures. Windows long-path support was already enabled. Install CMake 3.31.6 and select it for the build shell to use Ninja 1.12.1. [Expo Windows long-path guidance](https://docs.expo.dev/troubleshooting/windows-long-paths/)

```powershell
& $androidCli --no-metrics sdk install 'cmake/3.31.6'
$env:GRADLE_OPTS = '-Dorg.gradle.project.android.cmakeVersion=3.31.6 -Dorg.gradle.workers.max=6'
```

## Run the Android app

Start an API 36 x86_64 emulator from Android Studio Device Manager or connect a USB debugging-enabled device. From the repository root, run:

```powershell
adb devices
npm run android --workspace @moneta/mobile
```

T1 used an AOSP Pixel 7 profile. To create and start it from the command line:

```powershell
'no' | & "$env:ANDROID_HOME\cmdline-tools\latest\bin\avdmanager.bat" create avd --name Moneta_T1_API36 --package 'system-images;android-36;default;x86_64' --device pixel_7
emulator -avd Moneta_T1_API36
```

For an emulator-free debug APK, run `npm run android:build --workspace @moneta/mobile`, then run `./gradlew.bat :app:assembleDebug` from `apps/mobile/android`. The APK is `apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk`. The generated native project is ignored by Git. For JavaScript-only changes to an installed build, run `npm run dev --workspace @moneta/mobile`.

## Sample data and wallet check

When `EXPO_PUBLIC_PROXY_URL` is unset, Explore and Jar use the shared sample data. The Scan button loads the sample scan. To try a deployed proxy, set `EXPO_PUBLIC_PROXY_URL` to its public base URL before starting Metro. The workspace install supplies `@moneta/shared` and `@moneta/shared/fixtures` to Metro.

1. Install [Solana Mobile Fake Wallet](https://github.com/solana-mobile/mobile-wallet-adapter/releases/tag/v2.2.0) on the emulator with `adb install path/to/fakewallet-v1-release.apk`.
2. In Moneta, verify Devnet is active under Settings → Cluster. Open Jar and approve the wallet connection in Fake Wallet.
3. Fund the public test address with devnet SOL so the wallet can pay the transaction fee.
4. In Jar, press **Sign and Send Transaction** with the default memo `Moneta T1 test` and approve it in Fake Wallet. Copy the returned signature into the [Solana Explorer on devnet](https://explorer.solana.com/?cluster=devnet) to verify the transaction.
