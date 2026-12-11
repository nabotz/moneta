# Purchase confirmation v3 on Android

The test reopened an existing $5 Apple Demo receipt on the T1 dev client with a temporary local preview selector. It verified the Simulated buy heading, ticker pin, quantity, wallet proof, View Jar and Done. Share receipt was absent for the non-Genesis Fake Wallet. The preview selector was removed after capture.

[Demo receipt](v3-demo-receipt.png)

The quantity leads, with a shared gold pin that settles in 220 ms and switches to a static tag with Reduce Motion. A solid gold rule replaces the receipt gradient. The Mainnet heading uses You now own. The Seeker gate and share payload are unchanged. Neither a new wallet signature nor a Mainnet transaction was part of this pass.

The Anti-slop pre-flight found one gradient in the app, the Scan camera scrim, and one accent for markers and controls. The receipt keeps contrast and scrollable details. Android three-button system navigation still shows a light bar on the existing dev client.
