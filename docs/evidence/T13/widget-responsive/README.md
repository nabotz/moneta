# Responsive launcher widget QA

Device QA for the owner-approved responsive Jar widget on branch `nabotz/widget-responsive` at commit `6574c11`. Emulator `emulator-5582` (AVD `Moneta_T1_API36`), Android API 36, x86_64, 420 dpi, 1080x2400, Dark theme (`cmd uimode night` reports `yes`), launcher `com.android.launcher3`.

Everything here comes from a debug APK rebuilt from the clean `6574c11` tree after a stale Codex lane had edited 11 widget files in this worktree. That lane's edits are not part of these captures; the coordinator saved them to `C:/Users/nabotz/moneta-release/widget-codex-uncommitted-2235.patch` and restored the tree. The APK was verified against the commit before install: `res/xml-v31/moneta_widget_info.xml` reports `minWidth`/`minHeight` 110dp, `minResizeWidth` 110dp, `minResizeHeight` 70dp, `targetCellWidth` 2, `targetCellHeight` 2, `resizeMode` 0x3, and the description string is "Your weekly save. Stretch it wide to see prices."

## What each capture shows

| File | Size | Shape | Font scale | State |
|---|---|---|---|---|
| [01-picker-square.png](01-picker-square.png) | 2 × 2 | — | 1.0 | Widget picker entry: the square preview reading `Weekly save on Wednesday`, `$5.25`, `into Apple stock`, `Save now`; the label `Moneta Jar`; the size line `2 × 2`; and the description `Your weekly save. Stretch it wide to see prices.` |
| [02-square-1x-done.png](02-square-1x-done.png) | 2 × 2 | — | 1.0 | Extra: the confirmed state, `Weekly save on Wednesday` over `Saved this week` and `Open Jar` |
| [03-square-1x-next-save.png](03-square-1x-next-save.png) | 2 × 2 | — | 1.0 | The square on a Demo plan with an unconfirmed next save: `Weekly save on Friday`, `$5.00`, `into Apple stock`, `Save now` |
| [04-square-2x-next-save.png](04-square-2x-next-save.png) | 2 × 2 | — | 2.0 | Same square at 200 percent text; the caption, amount, company and action all still fit with no clipping |
| [05-wide-4x2-2x-next-save.png](05-wide-4x2-2x-next-save.png) | 4 × 2 | — | 2.0 | Wide form at 200 percent text: caption, `$5.00`, `into Apple stock`, `Save now`, and the full-width quote row `AAPL $347.51 +2.1%` with `Source: CoinGecko` |
| [06-wide-4x2-1x-next-save.png](06-wide-4x2-1x-next-save.png) | 4 × 2 | — | 1.0 | Wide form at normal text, same content as above |
| [07-row-4x1-1x-next-save.png](07-row-4x1-1x-next-save.png) | 4 × 1 | — | 1.0 | One-row form: `$5.00`, `into Apple stock`, `Save now`. No caption and no quotes, which matches the layout rule that only a 2-row height earns the quote row |
| [08-row-4x1-2x-next-save.png](08-row-4x1-2x-next-save.png) | 4 × 1 | — | 2.0 | One-row form at 200 percent text; the amount and company share the row and the action stays 48dp |
| [09-wide-not-connected.png](09-wide-not-connected.png) | 4 × 2 | — | 1.0 | Not-connected state with prices still available: `Open Moneta to connect a wallet` with `Connect wallet`, over `NVDA $135.58 −4.2%`, `MU $705.67 +3.4%`, `AAPL $347.51 +2.1%` and the CoinGecko credit |
| [10-square-not-connected.png](10-square-not-connected.png) | 2 × 2 | — | 1.0 | The same not-connected state folded into the square: one status line and one action |

## How the states were produced

The done state (`02`) came from a Demo wallet with a confirmed weekly save. To reach a next-save state I cleared the app data, reopened through the dev launcher, connected the Demo wallet in Fake Wallet (`fakewallet account 0`), and created a weekly plan without confirming a save: Apple at 100 percent, `$5.00` a week, save day Friday. The Jar then read `$5.00 of Apple`, `Planned for Friday 18 December`. Tesla could not be added because the live catalog returned `No matching companies.` for that search at the time, so the plan is Apple only.

The not-connected captures (`09`, `10`) came from disconnecting the wallet on the Jar screen with the plan still stored. The widget kept its quotes and switched to the connect prompt.

## Resizing

The 4 × 2 form was reached with the launcher's own resize handle, dragging the right edge from x=691 to x=1035. The 4 × 1 form could not be reached by gesture: the launcher accepted the one-row frame during the drag but snapped the height back to two rows on release, every attempt. To prove the one-row layout renders, I set `spanY=1` for the widget row in `/data/data/com.android.launcher3/databases/launcher.db` and restarted the launcher. Android then handed the widget a one-row slot and it rendered the short layout. So captures `07` and `08` show the real one-row RemoteViews on the real launcher, but the slot was set through the launcher database rather than a resize gesture. Font scale was returned to 1.0 and `spanY` to 2 afterwards.

## Checks

Font scale was read back with `settings get system font_scale` before every pair of captures. All ten PNGs are 1080 × 2400 and decode to the widget surface color `#10282C` on the dark desktop `#100E19`, so each one contains a real widget render rather than a blank or stale screen. Metro ran with `--clear` and was stopped afterwards.

## Not done

The 4 × 1 slot could not be set by dragging, as described above. Mainnet, signed builds and live Scan were out of scope here.
