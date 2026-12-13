# Android QA for removing the Jar memo card

13 December 2026 WIB. Moneta debug client on Android API 36 (`Moneta_T1_API36`, `emulator-5582`), using the production Moneta proxy. Settings showed Demo. The Fake Wallet account was already connected. Metro started with `--clear` after the source change and with dotenv loading disabled.

## Jar at the bottom

- [Dark mode](memo-card-removal-dark.png)
- [Light mode](memo-card-removal-light.png)

In both themes, repeated upward swipes stopped at the connected wallet card below the mix, recap and CoinGecko credit. The accessibility tree showed the account label, address, **Reconnect wallet**, and **Disconnect wallet** above the tab bar. The memo card was absent. This was a display check with the existing connection. Dark mode was restored afterward.

The Jar render, its memo-only signer wiring, and the template tools directory were removed. The Jar was the only caller outside that directory. The separate Buy transaction path still uses the memo package and the shared Solana fee check, so both remain in the app. The README known gap and the two roadmap references now reflect the owner-approved removal.

## Anti-slop pre-flight

1. The holdings ring remains the Jar’s visual focus. At the bottom, the company rows, recap, credit and wallet controls now end the page.
2. The Scan scrim remains the sole gradient. The Jar retains one gold action accent, and the bottom of the captured screen has one card around the wallet controls.
3. The source scan found no new visible copy, middle-dot metadata, emoticons or decorative uppercase labels. Both screenshots retain the linked CoinGecko attribution.
4. The existing Jar muted text measures at least 5.45:1 against its surfaces. Reconnect and Disconnect measured 48dp tall in both captures.
5. At 25% scale, the wallet card is visibly the final section above the native tabs in both themes.

## Checks

- `npm test` returned `Test Files 34 passed (34)` and `Tests 375 passed (375)`.
- `npm exec --workspace @moneta/mobile -- tsc --noEmit` and `npm run lint:check --workspace @moneta/mobile` exited 0.
- The public wallet hook type excludes the raw SDK transaction signer. The new type assertion failed on the original return shape and passed after the hook omitted the signer.
- Prettier passed for the changed mobile sources, the roadmap and this evidence file. `README.md` and `docs/DECISIONS.md` had the same formatting warnings on the base commit `2bea231`. Their changes are one removed bullet and one appended decision, respectively.
- `git diff --check` exited 0.
- `rg -n 'Sign and Send Transaction|Moneta T1 test' apps/mobile/src` returned no matches (exit 1). A separate search found no remaining imports of the deleted tools or memo helpers.

No dependencies were added.
