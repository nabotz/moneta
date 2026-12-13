# Moneta banner proposals

The owner selected **01. Camera to company** on 13 December 2026. Both files are opaque RGB PNGs at **1200 × 600 px** and use the approved Argus icon, Geist, peacock blue and pin gold.

| Direction | Rationale | Screenshot sources |
| --- | --- | --- |
| [01. Camera to company](01-camera-to-company.png), selected | The gold viewfinder frames the same photo that appears in the app. An enlarged crop keeps **Sample result, built from bundled example data**, the underlined **Powered by CoinGecko API** credit and the gold **Review $5 demo buy of Apple** button visible inside the phone. | Dark saved Apple result from `e6b553b:docs/evidence/T7/jar-ring/08-scan-demo-buy.png` on `nabotz/jar-ring-finish`. The frame crops Android chrome and bottom whitespace. |
| [02. Weekly Jar](02-weekly-jar.png), rejected | The real **Save now** widget overlaps the Jar from the same signed QA run. Both show the Nvidia example, so the pairing reads as one weekly save. | [Signed Jar after save](../../../evidence/T13/signed-f8f3054/qa/23-weekly-demo-jar.png) and [signed widget before save](../../../evidence/T13/signed-f8f3054/qa/18-widget-ready-save-now.png), cropped to the widget. |

After the freeze, compare direction 01 with a Dark saved Apple result captured from the final signed APK. Confirm the nearby sample label, linked credit and gold action before uploading the banner.

## Anti-slop pre-flight

- Each banner has one focal composition. The camera viewfinder leads direction 01 and the widget-to-Jar pairing leads direction 02.
- Both use solid surfaces, zero added gradients and one accent, gold. The first has one device frame. The second adds one widget crop.
- The headlines and supporting copy use sentence case, with no em dashes, middle-dot separators or emoji. `AAPL` and `NVDA` are tickers from the app captures.
- Banner headline and body colors pass AA against the peacock fields. The in-app controls are pixels in an illustrative PNG.
- Rechecked direction 01 at 300 × 150 px (25%). The headline, AAPL photo composition, phone silhouette and gold action are distinct at thumbnail size. At 1200 × 600, the saved-result label and credit are readable in the phone. Direction 02 retains its original pixels.
