# Signed f8f3054: notifications, reminders and background work on a release build

13 December 2026 WIB, by Claude. The earlier [clean-install QA](qa/README.md) covered startup, the saved Scan, a Demo buy and the widget weekly save. This pass covers the parts of T13 that had only run on debug builds, because the `cbe3ecb` crash showed that R8 can break reflective startup paths that debug builds never exercise.

## Setup

- APK `release-artifacts/f8f3054/moneta-f8f3054-universal.apk`, SHA-256 `3f9d2f0eadb81f7097a3d1154f09672eb04ce648cbf1991c4598fdeb4bbf1742`, signed release with R8.
- AVD `Moneta_Release_QA_API36` (API 36, x86_64) on port 5580 with `-read-only -no-snapshot-load -no-snapshot-save`, so the base image is unchanged. The older Moneta package was uninstalled first. Fake Wallet stayed installed. Time zone Asia/Bangkok (UTC+7, same as WIB).
- No live Scan request, no Mainnet action, no Metro.

## Results

| Check                         | Result                                                                                                                                                                                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Clean install and network     | Explore opened. **Network** showed **Demo** by default.                                                                                                                                                                              |
| Wallet                        | **Connect wallet** opened Fake Wallet with **Verification successful** for the Moneta HTTPS identity. Approved once.                                                                                                                 |
| Plan and permission           | Jar plan with Nvidia at 100%, $5 a week, Sunday. **Weekly reminder** on. Turning on **Price moves** raised the Android notification permission prompt. Allowed.                                                                      |
| Test alert                    | **Send a test alert** posted one notification on channel `jar-price-moves`: title `Nvidia is down 4.5% this week`, text `Your $5 buys more today.`, two actions.                                                                     |
| Alert actions                 | **Review $5 buy** opened the Nvidia $5 Demo review without signing. A second test alert with **Not now** dismissed the notification and left Moneta in the background.                                                               |
| Weekly reminder alarms        | After **Save plan**, AlarmManager held two `expo.modules.notifications` RTC_WAKEUP alarms for Moneta: 13 Dec 09:00 (the priced, dated reminder) and 20 Dec 09:00 (the neutral recurring reminder).                                   |
| Background task, warm         | `cmd jobscheduler run -f` on the WorkManager job ran `expo.modules.backgroundtask.BackgroundTaskWork`, executed `moneta-jar-pulse`, returned `SUCCESS` and re-enqueued with a 60-minute delay.                                       |
| Background task, cold process | After `am kill`, the scheduler started a new process with no activity. The headless JS task registered `moneta-jar-pulse` and `moneta-price-dismiss`, finished in 1.9 seconds, returned `SUCCESS` and re-enqueued.                   |
| Reboot                        | After `adb reboot`, both reminder alarms and the WorkManager job were registered again.                                                                                                                                              |
| Natural weekly delivery       | At **09:20 WIB**, Android posted **Time to save** with “Open your Jar to review this week’s save.” and **Review save**. The posted tag was `moneta.jar.weekly`, the neutral reminder. [Notification shade](weekly-reminder-0920.png) |
| Crashes                       | The crash buffer had no Moneta entries for the run.                                                                                                                                                                                  |

## Sunday reminder investigation

- The Demo Nvidia plan was saved at **08:12 WIB**. It initially had a priced alarm for **09:00** and the neutral fallback deferred to **20 Dec**. AlarmManager history shows the Moneta Expo notification alarm due at **09:00** was canceled at **08:33:20 WIB**. After the neutral delivery at **09:20**, the next alarm was **20 Dec at 09:00**. Android had scheduled the recurring alarm with a one-hour delivery window.
- The signed Jar showed “Refresh the catalog and holdings before the next save” and **Check again**. The retry still showed that state. For a zero-holdings Demo Jar, this is the stale-catalog branch: a catalog response marked stale or a failed refresh with cached data. The Next save card requires a ready recommendation. With a ready catalog and eligible quote, a plan can produce a Next save card from $0.00. [Signed Jar retry state](jar-stale-catalog.png), [Debug Jar before its first save](../../T7/jar-ring/06-jar-planned-mix.png)
- The stale-catalog path also withdraws the price copy. The Jar recommendation becomes unavailable, so the widget snapshot has no proposed company or amount, and `updateWeeklyReminder` writes the Sunday entry with `copy: null`. `weeklyCopy(0)` accepts the Sunday entry. Without a usable body, `reconcilePrice` restores this week’s neutral reminder and cancels the dated alarm before 09:00. This matches the cancellation and the stale Jar state. The release logs do not show the specific catalog response or refetch error at 08:33.
- The scheduler was left as shipped. Preserving a previously scheduled priced reminder through a transient catalog failure would need a way to distinguish that failure from a changed plan or an expired quote.

## Not covered

- A pinned widget refresh after background work, Doze on a physical phone, and the owner's launcher are covered by the owner phone test on the same APK.
- The final source adds the attribution label, version 1.0.0 and the Scan layout change. Repeat these checks on the final signed APK.
