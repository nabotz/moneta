# T7 local reminder emulator check

On December 9, 2026, the coordinator tested logic commit `11b1674` on `emulator-5554` (Android API 36, x86_64). The signed debug dev client included `expo-notifications` 58.1.11. `adb install -r -t` succeeded and preserved app data. Metro used sample data with Expo dotenv loading disabled.

The check used a temporary screen that called the production reminder manager and mounted the production notification navigation hook once the root navigator was ready.

| Action | Observed result |
|---|---|
| Decline Moneta's Android notification prompt | The manager returned `denied` and listed zero reminders. |
| Request permission again and allow | The manager returned `scheduled` and listed one Monday reminder. |
| Schedule Monday again, then change to Thursday | The list held one reminder after each action and reflected the new weekday. |
| Clear the reminder | The manager returned `off` and listed zero reminders. |
| Tap a one-off test notification while Moneta is in the background | Android brought Moneta forward and opened the Jar tab. |
| Tap a one-off test notification after stopping the Moneta process | Android started Moneta and the Jar tab appeared after the app loaded. |

The one-off notification used the same channel, text, and feature marker as the weekly reminder. The test confirmed the registered weekly schedule and tap behavior. Weekly delivery at the selected local time remains subject to Android's best-effort scheduling.

The coordinator removed the temporary screen and navigation wiring and restored the test notification permission to its initial state. The follow-up integration tested the Jar editor and Save now flow. [Integrated Jar checks](integration/README.md)
