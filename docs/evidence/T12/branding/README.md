# Argus eye launcher preview

The owner selected concept J on 11 December. The launch mark uses the eye from Juno's peacock, with a gold ring that evokes a coin. The retained [SVG masters](../../../design/argus) preserve the approved geometry and transparent cutouts.

| Light wallpaper | Dark wallpaper | Android themed |
| --- | --- | --- |
| ![Light wallpaper](argus-launcher-light.png) | ![Dark wallpaper](argus-launcher-dark.png) | ![Themed icon](argus-launcher-themed.png) |

These are pre-build composites made from the production PNG layers with a circular mask. Android controls the actual mask and the themed icon colors. The checked-in generator uses Pillow. The [store icon](../../../release/assets/moneta-icon-512.png) is an opaque 512 x 512 PNG.

The splash uses the transparent motif on `#0A0A0B` for dark system appearance and `#FFFFFF` for light. Expo keeps its automatic appearance setting. The app opens in its approved Dark theme. Android uses a dark backdrop and light navigation controls, with navigation-bar contrast enforcement disabled on Android 10 and later. Check the launcher, cold splash and three-button and gesture navigation on the authorized APK.

For the Anti-slop pre-flight, the eye is the only focal element on the native splash. The mark has no text or gradients. The adaptive layer fits the 66 dp safe zone and the preview shows the layered mark at launcher size. The mobile and store icons have separate opacity requirements, and the SVG knockouts remain transparent in the adaptive layers.

## Pre-build checks

- The four source SVGs match the approved masters byte-for-byte. The raster foreground and monochrome artwork reach 241.5 px from center at half opacity, within the 312.9 px radius for the adaptive icon safe zone.
- Expo config introspection resolves the solid adaptive background, matching splash image in both appearance variants and both Android navigation theme attributes.
- All 337 tests, mobile typecheck and Expo lint passed. This pass added no dependency.
