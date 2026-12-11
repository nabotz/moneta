# Scan v3 on Android

The Scan tab opens to the camera controls. It can resume a granted preview, asks for permission on the shutter action, and releases the camera when leaving the tab. Gallery and the sample remain available after a denial. A local camera or gallery photo opens the existing review before the user submits it.

The result keeps tags in the fixed photo slots defined by contract v1. The tag pop and gold ring share a 220 ms animation and the five-tag sequence finishes within 300 ms. Reduce Motion leaves them still. The eligible Apple sample has one bottom action for the $5 Demo review. Asset rows still open details, and the bottom action changes to Scan another photo when Demo review is unavailable.

## Android API 36

- Existing T1 dev client on `emulator-5554`. Camera, gallery and sample actions were visible. Denying the runtime permission exposed the Android Settings action. After granting one-time access, the camera rendered its emulator scene and the shutter opened a local photo review. [Camera](v3-scan-camera.png) and [Permission denied](v3-scan-permission-denied.png)
- With airplane mode on and Wi-Fi and mobile data off, the sample displayed the connection failure and the saved example action. The saved Apple result showed its photo, tag, attribution, photo license and Demo action. The action opened the $5 review. QA stopped before signing and restored connectivity. [Saved result](v3-scan-saved-result.png) and [Demo review](v3-scan-saved-review.png)
- At Android font scale 2.0 the compact guides and scroll container kept Gallery, the shutter and the sample action visible above the bottom navigation with measured targets of at least 48 dp. The emulator font scale was restored after the check. [Large text](v3-scan-font-scale-200.png)
- Vitest passed 24 files and 330 tests. Mobile typecheck, Expo lint and changed-file formatting passed.

The preview and the sample photo are the focal points. The scrim keeps controls readable over the camera, and the result uses gold for the scan tags. The measured shutter target was 72 dp. The final receipt still needs its v3 treatment to remove the legacy receipt gradient. Native haptics need an approved Android build and a device check.

The Jar and receipt pass moved the pin animation into the shared shell component. The saved-photo fallback still exposes the Apple pin, photo credit and Demo review on the T1 dev client. [Shared pin](v3-shared-pin.png)
