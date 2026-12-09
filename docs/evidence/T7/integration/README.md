# T7 integrated Android evidence

Tested on December 9, 2026 from integration commit `d6ceca3` with the existing Moneta dev client on `emulator-5554`. Metro ran with Expo dotenv loading disabled and the sample market data path. The Fake Wallet account had the existing T6 $5 Apple Demo receipt.

| Check | Result |
|---|---|
| First purchase before setup | Jar showed $5.00, the Apple holding and its simulated quantity before a plan existed. It showed the shortened address for the wallet without an SKR name. [Screenshot](01-demo-first-holding.png) |
| Weekly plan | Saved a $5 Wednesday plan with a 100% Nvidia target. Apple remained in the Demo holdings and outside the weekly target mix. The next save selected Nvidia. [Screenshot](02-weekly-save-nvidia.png) |
| Notification denial | Android asked for permission when the reminder was enabled. Declining displayed the reminder status and kept Save now available. |
| Cancel and resume | Declined the Fake Wallet prompt. Jar retained the $5 Nvidia review after a cold restart and offered Continue. [Screenshot](03-resume-after-decline.png) |
| Confirm through T6 | Continued the same reserved weekly occurrence, signed the Demo authorization in Fake Wallet, and opened Jar from the receipt. The total rose to $10.00. Jar marked the $5 Nvidia save complete for the week and removed the Continue action. [Screenshot](04-confirmed-weekly-save.png) |
| Reminder scheduling | Re-enabled reminders and allowed permission. Android registered one Moneta alarm for December 16 at 09:00 local time. Turning the reminder off cleared the alarm. The test restored the Android permission to its initial state. [Screenshot](05-weekly-reminder-enabled.png) |

The first integrated pass passed 177 Vitest tests, mobile typecheck, ESLint, Prettier and Android JavaScript export. The supporting [native reminder checks](../reminder-emulator.md) cover delivering a one-off notification and opening Jar. Weekly delivery at the chosen time and a wallet with a positive SKR profile remain outside this evidence.

## Review follow-up

The follow-up integration adds a regression test for raising the weekly amount after a carry entry is recorded. The edit reopens the current week using the new amount and preserves earlier carry. The full suite passed 178 tests with mobile typecheck, ESLint and Prettier.

On Android, the updated app registered one weekly Moneta alarm before disconnect. After disconnect, Jar displayed Connect wallet and Android had zero Moneta wakeup alarms. The notification permission was restored after testing.

Pi's re-review of `88c385b` passed in `ctx_7decb8e3d915`. It confirmed Demo holdings before a plan, recalculation after a weekly amount edit, and reminder cancellation on disconnect. The coordinator ran all 218 Vitest tests on the combined T3 and T6–T8 checkout and passed mobile typecheck, lint and format. The approved notification package resolved to `58.1.11` from the existing lockfile.

An alarm left by a wallet authorization revoked outside the app can survive a cold start that is already disconnected. An older review that reserves unused carry can also stay open until it is completed. The re-review recorded these as follow-up items.
