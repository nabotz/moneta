# v4 full mockup evidence, lane A

Android captures and mockup comparisons for Explore, Jar (including ring focus) and Buy review. The `mockup-vs-capture-*.png` files pair crops from the approved static mockup sheets (`balance-preview.png` / `balance-states.png`) with the named Android screenshot; these are not HTML prototype renders. Dark/Light 100% and 200% captures cover the listed states.

## Mockup comparisons

- Explore: `mockup-vs-capture-explore.png` uses `balance-preview.png` and `dark-100-explore.png`.
- Jar: `mockup-vs-capture-jar.png` uses `balance-preview.png` and `dark-100-jar.png`.
- Focused Jar: `mockup-vs-capture-jar-focus.png` uses `balance-states.png` and `dark-100-jar-focus.png`.
- Buy review: `mockup-vs-capture-buy.png` uses `balance-preview.png` and `dark-100-buy.png`.
- The Android screenshot files used in these composites were captured before the final shared icon-size and chart-fill/grid refinements. Lane C holds the emulator lock, so fresh post-fix screenshots remain pending; do not treat these composites as proof of those last two visual changes.

- Explore: `compare-explore.png`; Dark 100% `dark-100-explore.png`, `dark-100-explore-movers.png`, `dark-100-explore-market.png`; Light 100% `light-100-explore.png`, `light-100-explore-search.png`; Dark 200% `dark-200-explore.png`, `dark-200-explore-list.png`; Light 200% `light-200-explore.png`, `light-200-explore-list.png`.
- Jar and ring focus: `compare-jar.png`, `compare-jar-focus.png`; Dark 100% `dark-100-jar.png`, `dark-100-jar-focus.png`, `dark-100-jar-hidden.png`, `dark-100-jar-credit.png`, `dark-100-jar-recap.png`; Light 100% `light-100-jar.png`, `light-100-jar-focus.png`; Dark 200% `dark-200-jar.png`, `dark-200-jar-save.png`; Light 200% `light-200-jar.png`, `light-200-jar-save.png`.
- Buy review: `compare-buy.png`; Dark 100% `dark-100-buy.png`, `dark-100-buy-approval.png`; Light 100% `light-100-buy.png`, `light-100-buy-approval.png`, `light-100-buy-skr-disabled.png`; Dark 200% `dark-200-buy.png`, `dark-200-buy-mix.png`, `dark-200-buy-approval.png`; Light 200% `light-200-buy.png`, `light-200-buy-mix.png`, `light-200-buy-approval.png`.
- Wallet proof: `fake-wallet-sign.png`.

## Deliberate differences and safeguards

- The bell button is omitted as approved. Weekly movers scroll horizontally; there is no View all action.
- Explore shows the real cached/demo wallet balance and live-or-cached catalog state instead of hard-coded mock values. A stale or unavailable SKR quote remains disabled and explains why; the mockup's enabled-looking SKR choice does not override the freshness gate.
- Jar holdings, mix colors, amounts and save state reflect the selected wallet's actual Demo or Mainnet data. The comparison fixture uses Nvidia where the mockup uses Tesla; the implementation does not fabricate or substitute holdings to match the illustration. The focused ring likewise shows the real holding amount.
- Buy review keeps the owner-approved USDC/SKR toggle. SKR is available only with a current quote. Buy review retains reservation checks, Demo disclosures, the linked CoinGecko attribution, and the separate wallet approval step.
- The native Android status/system navigation chrome, display scale, device time and app data can differ from the static design image. Large-font layouts reflow and scroll rather than clipping content.
- This lane does not own the first-launch introduction or notification/widget deep-link routing; those remain governed by the owner requirements and their assigned implementation lane.
