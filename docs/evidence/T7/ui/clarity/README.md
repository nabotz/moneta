# Jar clarity on Android

The existing Fake Wallet Demo plan saved $5.25 per week, with 90% Apple and 10% Tesla. It held Apple only. The three panels show the same plan on the saved screen and in the two editor steps. [Jar review image](jar-clarity.png)

| Check | Observed |
|---|---|
| [Saved mix](saved-mix.png) | Apple shows “Now 100%, target 90%” and Tesla shows “Now 0%, target 10%”. A row with no current weight still uses the target-only label. |
| [Weight editor](weight-editor.png) | Both weight fields have a visible percent suffix. The input accessibility label carries the unit. |
| [Reminder off](reminder-off.png) | The off track uses the v3 muted token. The reminder stays off while reviewing the saved plan. |
| [200% text](weight-editor-200.png) | The company names, weight fields, percent suffixes and Remove actions fit at Android font scale 2.0. |

The previous off track matched `bg-default` at 1.00:1 in both themes. The v3 muted track measures 5.45:1 on dark `bg-default` and 5.75:1 on light `bg-default`. Against the editor page itself, it measures 5.86:1 dark and 6.32:1 light. The selected track keeps the foreground token.

Tested in the installed T1 dev client on Android API 36 using the stored Demo plan and a bundled Tesla catalog fixture. The draft was canceled and the system text size restored. The work adds no dependency, APK build or signing.

The Jar total and weekly mix retain their hierarchy. The patch uses the existing neutral palette and type, including tabular values elsewhere in the plan. The suffix supplements the number without another touch target. Visible copy, typography, contrast and the existing control hit areas passed the pre-flight. All 340 tests across 25 files, mobile typecheck, Expo lint and changed-file formatting passed.
