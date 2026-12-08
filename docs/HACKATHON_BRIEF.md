# Long Tail — a Coingecko API Hackathon on Solana

Source: https://superteam.fun/earn/hackathon/long-tail (fetched 2026-12-07)
Full per-track text: `docs/tracks/*.md`

## Key dates (UTC)
- Build window: 1 Dec – 15 Dec 2026, 23:59
- Free Analyst API key form: by **12 Dec, 23:59** → https://tally.so/r/4arjxO
- Results: 22 Dec 2026
- Analyst key expires: 31 Dec 2026

## Prizes — $125,682 total value, 5 tracks × 5 winners
| Track | 1st | 2nd | 3rd | 4th | 5th |
|---|---|---|---|---|---|
| AI Agents | $3,000 + Lite 1y | $2,000 + Lite 1y | $1,250 + Lite 1y | Analyst 1y | Analyst 1y |
| Trading & Financial Markets | same | | | | |
| Consumer Apps | same | | | | |
| Analytics, Data & Media | same | | | | |
| Seeker Mobile Apps | $3,000 + 3 Seekers + Analyst 1y | $2,000 + 2 Seekers + Analyst 1y | $1,250 + 1 Seeker + Analyst 1y | 1 Seeker + Analyst 6m | 1 Seeker + Analyst 6m |

Cash (USDC) only for 1st–3rd. Lite plan 1y = $5,988, Analyst 1y = $1,548. Places can go unawarded.

## Hard rules (all tracks)
- New work only, from 1 Dec. Extending an old project → README must say exactly what's new.
- One project = one track. Different projects can enter different tracks; win once per track.
- Coingecko API must be **core** to the product. Other APIs fine.
- Must use Solana: onchain data, wallet connect, signing, payments, or a program.
- Never commit API keys. Leaked keys / fabricated results = disqualified.
- Attribute Coingecko data wherever shown (attribution guide).
- AI tools allowed; a real person must own the entry.

## Not considered
- Slides/mockups/concept video without working build
- Coingecko mentioned but not meaningfully used
- Template / Builder Kit recipe reskinned
- (Seeker) web apps, PWAs, wrapped web apps; broken wallet flow on APK install

## Judging (all tracks)
1. Usefulness — real problem, specific user, "would someone use it next week?"
2. Coingecko data at work — data drives the product
3. Execution — works end to end, judge can run from README
4. Solana integration — meaningful
5. Design & demo — clear UX, clear 3-minute story

Track lenses:
- AI Agents: acts reliably on its own; answers grounded in data (every number traceable)
- Analytics: insight original & accurate; shareable
- Consumer: usable by someone new to crypto without help
- Trading: numbers right; risk handled (no need to show profit; paper trading OK)
- Seeker: only makes sense on a phone; wallet flow works on APK install. Bonus: SKR, Seeker Genesis Token, dApp Store-ready

Track picker: native Android → Seeker; main thing is the agent → AI Agents; trading/money tool (incl. bots) → Trading; people mainly *read* output → Analytics; people mainly *do* something → Consumer.

## Submission
Form fields: public GitHub repo, demo video ≤3 min (YouTube/Loom/X, public link), project name + one-line pitch, role of Coingecko API, how Solana is used, team X handles, optional feedback. Seeker adds: APK link (GitHub release OK); Solana answer must cover MWA or Seeker Connect.

README must include: setup steps, `.env.example` (no real keys), "How Coingecko API is used", "How Solana is used" (Seeker: "How Solana Mobile is used"), 2–4 screenshots/GIFs, and what was built since 1 Dec if extending. Also a live app/demo link (or repo if no UI).

Seeker extra requirements: scaffold with `npx solana-mobile@latest create` (official template), native Expo/RN/Kotlin, connect+sign via MWA or Seeker Connect, API key NOT in APK (use a proxy/backend), works on devnet or mainnet.

## API access (Analyst plan, free)
500k calls, 500 RPM, REST + WebSocket, exclusive endpoints (e.g. onchain megafilter). No webhooks (email support@coingecko.com, subject "[Hackathon] Webhook access"). Solana network ID in onchain endpoints: `solana`.

## Resources
- Long Tail Builder Kit (reference build per track + AI tool setup): https://faint-thicket-5vqq.here.now/
- Coingecko API docs: https://docs.coingecko.com/
- Builders Telegram: https://t.me/+uEoXo_kXpe84NjM9
- Claude Code setup:
  ```
  npx skills add coingecko/skills -g -y
  claude mcp add --transport http coingecko https://mcp.pro-api.coingecko.com/mcp
  claude mcp add --transport http coingecko-docs https://docs.coingecko.com/mcp
  # Seeker track also:
  npx skills add solana-mobile/solana-mobile-skills -g -y
  ```
- Build in public: tag @coingecko_api and @superteam (Seeker: also @solanamobile)
