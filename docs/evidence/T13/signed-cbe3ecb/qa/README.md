# Signed universal clean-install QA

**Release blocker.** Android crashed before Explore on the first start and on a retry from the launcher. Widget placement started the same process and reproduced the same exception. [Crash dialog](01-launcher-after-startup-crash.png) · [Filtered Android crash logs](02-startup-crash.txt)

- Source `cbe3ecb67e065bdd32d9cd979d8c09419ea28af0`. APK `moneta-cbe3ecb-universal.apk`, 164,100,181 bytes, SHA-256 `e7f81e2b837e5f12069da6a0bac6bda7aa68a04c853d131352ed09ed1c52994a`.
- Local verification passed for the single v2 release signer `fa40eff8964b8b542794d0d739c2e3ed96c0c7976541f9c1ea822fc993eec636`, 16 KiB ZIP alignment, and all four ABIs. Package `app.moneta.own`, version `0.0.0`, code `1`, min SDK `24`, target SDK `36`. The lead verified the production proxy bundle and Digital Asset Links response.
- Target `Moneta_Release_QA_API36` on `emulator-5580`, API 36 x86_64. Android reported boot complete. Moneta was absent and Fake Wallet was installed at preflight. The local install succeeded in 1.86 s at 21:26:13 WIB on December 12, 2026.

| Check | Result |
| --- | --- |
| Clean start | **Fail.** AndroidX `InitializationProvider` raised `NoSuchMethodException: androidx.work.impl.WorkDatabase_Impl.<init> []`. The APK's DEX contains `WorkDatabase_Impl` with zero constructor declarations. APK metadata identifies WorkManager 2.10.5 and Room 2.6.1. |
| Launcher widget discovery and placement | **Pass.** The Android picker listed **Moneta Jar**, 4 × 2, and bound it to the launcher. [Picker](03-launcher-widget-picker.png) · [Pinned widget](04-launcher-widget-after-add.png) |
| Widget prices, Jar plan and **Save now** | **Blocked.** Adding the widget reproduced the crash. The pinned widget stayed at **Open Moneta to load prices** and offered no save action. |
| Fake Wallet connect, Demo signature and receipt, saved Scan sample | **Blocked.** The app did not reach its first screen. There were no Scan interactions or network setting changes. |

The emulator remains running at Home with the candidate and its placeholder widget for the lead to inspect. This run added QA evidence only and introduced no dependencies.
