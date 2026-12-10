# Genesis receipt sharing

The Confirmed screen offers **Share receipt** after the existing mainnet lookup verifies the receipt wallet's Seeker Genesis Token. A tap opens Android's native share sheet with Moneta, the asset name, Seeker verification and a Demo or Mainnet label. Wallet identifiers, amounts and signatures stay out of the shared text. Scan, Buy, Jar and the standard receipt actions stay available for every compatible wallet.

## Anti-slop pre-flight

1. The confirmed quantity remains the largest element, grounded in the actual receipt.
2. The receipt keeps the app's one confirmation gradient, one accent and zero card wrappers.
3. The action and retry copy are in sentence case and use plain English. The new copy contains no emoji, middle dots, em dashes or all-caps labels.
4. The existing secondary button is at least 48 dp tall. Foreground contrast is 15.97:1 in light and 17.56:1 in dark on the default screen backgrounds. It is 14.64:1 in light and 15.99:1 in dark on the pressed surfaces.
5. At reduced scale the quantity and confirmation rule still lead the layout by source comparison with the [existing release receipt](listing/03-demo-receipt.png). A device pass with a verified Genesis wallet is needed to confirm the new footer at large font sizes and inspect the native chooser.

The implementation worker checked the render and payload with a mock. Pi passed source commit `fec43db` in `ctx_16e5fdcdcbdb`, and it merged at `727891b`. The existing replacement APK predates the action. Native chooser, failure recovery and large-text verification on the final signed candidate remain open.
