# Explore startup and controls

The owner reported that the signed `d968452` APK opened on Scan, that the category switch felt slow and that frequent vibration was distracting. The updated routes anchor native tabs on Explore, direct the root path to Explore and give Scan its own path.

| T1 dev-client check | Result |
| --- | --- |
| Cold process | Explore was the first screen, with Stocks selected and no camera prompt. [Cold startup](explore-cold-start.png) |
| Category taps | One tap showed ETFs and one tap showed Gold. A rapid Stocks, Gold, ETFs sequence settled on ETFs. [ETFs](explore-etfs.png), [Gold](explore-gold.png) |
| Android Back | From the Scan and Jar tabs, Back returned to Explore. Scan continued to present the shutter permission action. |

The selected label, gold marker and indicator update from the press. The indicator settles in 180 ms and snaps when Reduce Motion is enabled. Explore defers changes to catalog rows and memoizes its item renderer and rows.

The haptic call sites are the open camera shutter, valid wallet approval and successful Jar plan save. Android uses the OS shutter and confirmation effects. iOS keeps impact feedback for those actions. Tabs, chips and generic primary actions have no haptic call. Physical haptic feedback and the system touch setting need the next authorized APK on a phone.

Automatic execution review blocked the Metro command with the production proxy URL. The emulator passed with bundled fixtures via the existing dev client. There was no APK build, native dependency change, signature or live Scan. All 337 tests, mobile typecheck and Expo lint passed. The evidence above predates the separately approved Explore home layout.
