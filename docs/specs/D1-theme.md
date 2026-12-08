# D1 — Moneta v2 theme

Apply the approved design in `docs/DESIGN.md` to the Android shell and its existing fixture screens. These screens give the Buy, Jar, Explore and Scan tasks a working light and dark foundation. The roadmap assigns the work to D1.

## Owned paths

- Mobile theme, tab and settings chrome, and presentation in the existing Scan, Explore and Jar fixture views, including the Jar's wallet account display.
- `docs/design/` for the Penpot token import and migration notes, `docs/evidence/D1/` for verification, and `docs/DESIGN.md` and `docs/DECISIONS.md` for design decisions.

Use contract v1 as it stands. Preserve the template wallet flow and fixture behavior. Camera, swaps, new Jar behavior, and asset detail belong to their feature tasks.

## Acceptance

- System, Light and Dark apply one palette to navigation, screen backgrounds and shared controls.
- Scan, Explore and Jar retain their existing behavior and CoinGecko attribution. Price changes remain legible in both themes.
- Verify both modes on Android, run the `docs/ANTI_SLOP.md` pre-flight, and record typecheck, lint, tests and screenshots under `docs/evidence/D1/`.
- Penpot receives the existing Figma v2 design when both design sessions are available. The v2 token sets can be imported into Penpot separately.
