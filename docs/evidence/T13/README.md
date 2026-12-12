# Jar widget and alert QA

Android API 36, `Moneta_T1_API36`, with the approved x86_64 debug dev client. The launcher reports Moneta Jar as 4 wide by 2 high. The app uses a local Expo module and Android RemoteViews with system sans. The module stores display data without an address. Expo's periodic task registers a 60-minute minimum, and Android chooses when it runs.

## Launcher and actions

| State | Evidence |
|---|---|
| Picker and saved Jar | [4×2 picker](widget-picker.png), [existing Demo plan](widget-jar.png) |
| No plan and cached prices | [Moving this week](widget-no-jar.png), [stale footer](widget-stale.png) |
| After a weekly save and with no available review | [Saved this week](widget-done.png), [open Jar prompt](widget-unavailable.png) |
| Widget taps | [Header opens Jar](widget-header-action.png), [Start a Jar opens Jar](widget-start-action.png), [column opens asset](widget-column-action.png), [Save now opens the $5.25 Demo review](widget-save-action.png) |
| Android forced task | [Updated widget](widget-background-run.png) |

The forced WorkManager run used `adb shell cmd jobscheduler run -f -n androidx.work.systemjobscheduler app.moneta.own 0`. The emulator reported `Running job [FORCED]` and the visible widget time advanced from 1:38 PM to 1:41 PM while the launcher remained in front.

## Notifications and Jar settings

| Check | Evidence |
|---|---|
| Draft settings | [Off](settings-off.png), [on at 5%](settings-on.png), [permission denied](settings-denied.png), [200% text](settings-large-text.png) |
| Down move | [Expanded Tesla notification](alert-down.png), [Review $5 buy opens the Demo review](alert-down-action.png) |
| Up move | [Expanded Tesla notification](alert-up.png), [Why it moved opens TSLA](alert-up-action.png) |
| Weekly | [Reminder with a price line](alert-weekly.png), [Review save opens the Demo review](alert-weekly-action.png) |

The settings test used the existing Demo plan and a temporary Tesla market fixture. The notification tests used Android delivery and actions. Both the up and down test alerts came from the editor. Not now removed the alert. The no-plan, stale, confirmed and unavailable widget captures used deterministic inputs through the real payload builder and renderer. The weekly capture used the same copy formatter and Android action category with an immediate fixture trigger. The scheduled-time freshness and fallback are covered by unit tests.

The launcher refresh explicitly clears old optional views before rendering. This prevents Save now from carrying over from a ready Jar into a confirmed or unavailable state. Touch actions show their destination through accessibility labels, and the settings remain readable at 200 percent text. The pre-flight checked English copy, neutral surfaces, signed moves, focusable controls and the existing muted switch contrast.

## Lifecycle follow-up

- A seeded previous-week save first showed `Saved this week`. A forced WorkManager run (`adb shell cmd jobscheduler run -f -n androidx.work.systemjobscheduler app.moneta.own 1`) replaced it with `Open Jar to plan your save`, while the launcher kept the market column and exact attribution. A local Sunday boundary test also covers expiry. [Seeded state](lifecycle-widget-before.png) [After background refresh](lifecycle-widget-rollover.png)
- Android listed a priced `date` request for December 13 at 09:00 WIB and a neutral `weekly` request that skips that same occurrence. `dumpsys alarm` confirmed Moneta alarms for December 13 and December 20 at 09:00, seven days apart. The one-shot price is never part of the recurring request. The overdue-alarm test covers an inexact Android delivery still pending after 09:00. [Schedule evidence](lifecycle-schedules.png)
- The notification shade shows `Data by CoinGecko API` on an immediate fixture replay of the scheduled price content and category. This capture used the real Android notification renderer. The dated alarm was inspected in AlarmManager without waiting a week. [Priced notification attribution](lifecycle-priced-reminder.png)
- Regression tests cover a rejected first notification with a successful second notification in the same batch, and price-alert links with duplicated parameters, an incorrect mode, a custom amount, or a Jar occurrence id.

All 357 source tests, the mobile and proxy typechecks, Expo lint, mobile formatting and the x86_64 debug assembly passed. The approved dependencies are `expo-background-task` for periodic Android work and its first-party companion `expo-task-manager` for task registration. `unimodules-app-loader` is their transitive Expo dependency. The local fallback trigger compiles against the existing Expo Notifications AAR that the app already links. The APK was built for emulator debug QA. The known Windows native path issue was resolved with the CMake 3.31.6 runbook setting.

See [live /pulse and logo verification](worker.md). Signed builds, live Scan, Mainnet trades and publication remain gated.
