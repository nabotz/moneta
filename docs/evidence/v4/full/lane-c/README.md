# Lane C visual evidence

Device: shared `emulator-5582`, 1080 × 2400 px, 420 dpi, gesture navigation. Captures are native Android screenshots. Font scale was set to 1.0 or 2.0 using Android Settings. All four requested theme/scale states are captured for Introduction and Connect wallet in `captures/`.

## Approved reference comparison

- `comparisons/intro-dark-100-side-by-side.png` places the app capture beside the Introduction phone from `docs/design/v4/balance-discovery.png`. The approved Balance orbit, mark and primary/secondary actions are retained. Skip is an added header action per owner direction.
- `comparisons/connect-dark-100-side-by-side.png` places Connect wallet beside the same approved Balance orbit reference. The screen-specific wallet/network/funds copy and Connect wallet/Skip actions are intentional; the mockup does not show a dedicated Connect wallet screen.

The approved source image is cropped to its leftmost phone and scaled to the emulator capture viewport for side-by-side inspection. App screenshots remain unaltered in `captures/`.

## Captures

- `captures/intro-dark-100.png`, `intro-light-100.png`, `intro-dark-200.png`, `intro-light-200.png`
- `captures/connect-dark-100.png`, `connect-light-100.png`, `connect-dark-200.png`, `connect-light-200.png`
- `captures/connect-dark-200.png` and `connect-light-200.png` are scrolled to expose the network disclosure at large font size. Large text requires scrolling; no disclosure is hidden after scrolling.

## Outstanding visual proof

The requested approval-return, signed-success, receipt and Genesis share-preview app captures are not included. The installed Fake Wallet showed `Status: Verification failed` during MWA authorization; I declined the request rather than approving a wallet authorization with a failed verification status. Therefore I could not reach the signed receipt path for real app captures. `docs/design/v4/balance-states.png` contains the approved success reference, but it is not represented as an app capture here. These screens still need a safe Fake Wallet run and side-by-side comparison before lane C visual proof is complete.

No visual comparison against Focus or Compact directions was used. The emulator was returned to Dark, font scale 1.0 and gesture navigation. Metro on port 8081 belonged to lane A and was left running; lane C's Metro on 8082 was stopped.
