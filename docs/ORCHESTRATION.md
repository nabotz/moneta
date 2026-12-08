# Agent orchestration design (Orca) — DRAFT for discussion

## Roles
| Role | Who | Owns |
|---|---|---|
| Owner / PM | the user | product decisions, gates, Android Studio, accounts & keys, demo video, submission |
| Coordinator | Claude (this chat) | Orca Run + Task DAG, specs, API contract, answering worker questions, merges, `docs/STATUS.md` |
| Builders | Claude / Codex / custom provider workers | one Task each, in their own git worktree + branch |
| Reviewers | a worker from a different provider than the author | review the branch diff before merge |
| QA (optional) | one worker that owns the emulator | runs the app, screenshots, Seeker-rule checks |

## Orca primitives used
- One **Run** (`run-create --objective`), **Tasks** with `--deps` (DAG), `task-list --ready` to start what's unblocked.
- `worker-start --task <id> --agent <claude|codex|...> --worktree new-child --name <task>` → isolated worktree per builder.
- Workers ask the coordinator with `ask`; coordinator answers with `reply`, steers with `send`; workers finish with `worker_done` + evidence.
- Groups (`@codex`, `@all`) only for deliberate broadcasts (e.g. contract v2).
- Max ~4 workers at once (Orca guidance; also protects rate limits).

## Task lifecycle
```
spec (self-contained: goal, owned folders, contract version, acceptance checks, evidence)
  → builder works in its worktree/branch
  → builder runs checks (typecheck, tests, lint, screenshots) → worker_done with evidence
  → reviewer (other provider) reviews the diff → fixes go back to the builder via send
  → coordinator merges to main → dependent Tasks become ready
```

## Isolation rules
- Module = ownership: `apps/mobile`, `apps/proxy`, `packages/shared`, `scripts`+`data`. A builder edits only its folders.
- `packages/shared` (contract) changes only through the coordinator; builders request changes with `ask`.
- `.env` is untracked → new worktrees will NOT have it. Needs a setup step that copies it (or a key path outside the repo). Never commit it.
- Only one emulator → mobile UI tasks that need it run one at a time, or the QA worker owns it.

## Provider strategy (options)
- A. By module (one provider per module) — consistent code.
- B. Cross-review — author ≠ reviewer provider.
- C. Competition — two providers build the same critical piece, keep the better one (costs 2×). Candidate: vision `/scan` quality.
Proposal: A + B everywhere, C only for `/scan`.

## Gates for the owner
- G1 after T0: repo structure, contract v1, UI style direction.
- G2 after Phase 1: MWA connect/sign on emulator, `/scan` results on the eval photos.
- G3 before pushing a public GitHub repo: secret scan of repo + history.
- G4 before submission: final APK, README, video.
Coordinator escalates anything not derivable from specs/docs; otherwise answers workers directly.

## Guardrails (go into AGENTS.md + CLAUDE.md)
English app copy · no secrets in code/logs/APK · Coingecko & vision only via the proxy · "Data by CoinGecko API" attribution · contract-first · small diffs with evidence · no new dependency without a note · Seeker rules (official template, native, MWA sign works, key not in APK) · don't touch other modules.

## Risks
Merge conflicts (module boundaries), context drift (shared docs + STATUS.md), rate limits/cost (cap concurrency, effort per task), "done" without proof (evidence required), emulator contention, `.env` missing in worktrees.

## Decisions (7 Dec)
- Merge: **coordinator merges after the cross-review passes**; owner checks at gates G1–G4.
- Workers start with **`--keep-open`** so the owner can watch and chat with them.
- Concurrency cap: **4**.
- Provider strategy: **save Claude usage** (Claude session limit already 34% used on 7 Dec):
  - Claude = coordinator only (+ contract/security review at gates). No Claude builders by default; if one is needed, run it with a smaller model via `--model` (owner picks).
  - Builders = Codex + the other/custom providers; cross-review between those two.
  - No "competition" strategy on Claude; if used for `/scan`, run it Codex vs the other provider.
  - Coordinator stays lean: specs as files (`--spec-file`), docs are the single source workers read themselves, decisions on evidence + reviewer summaries, no re-running checks unless there's a gap.
  - The in-app vision model is billed through its own API key, separate from Claude/Codex subscription limits.

## UI design (decided 7 Dec)
- Coordinator (Claude) designs once up front: design system (colors, type, components) + mockups of 5 key screens (Scan, Photo results, Asset detail, Jar, Explore/ETF), **in Figma**.
- Style: **clean & calm** — modern finance app feel (Robinhood/Cash App), white/dark base, one accent color, big clear numbers. English copy.
- Owner approves at G1 → coordinator turns it into one `theme` file + base components in `apps/mobile` → builders implement screens from mockups + theme only → QA compares screenshots with mockups.

## Operating SOP (draft 7 Dec)

### Workspace & git
- Orca currently registers `F:\Hackathon\Longtail` as a **folder** project. Child worktrees need a **git** project → `git init`, then register it as git in Orca.
- Each Task runs in its own child worktree + branch `t<n>-<slug>`; coordinator stays in the main checkout.
- Orca repo `hookSettings.scripts.setup` runs on every new worktree (policy now `run-by-default`, `start-immediately`). Plan: setup script copies `.env` from the main checkout and installs deps; switch startup policy to **wait-for-setup** so agents start with deps + keys in place. (Set in Orca project settings — exact place to confirm when we configure it.)

### Single source of truth (files every agent reads)
| File | Purpose |
|---|---|
| `AGENTS.md` | the rules (Codex, OpenCode, Cursor, Copilot read it) |
| `CLAUDE.md`, `GEMINI.md` | one line: "follow AGENTS.md" — same rules for every provider |
| `docs/specs/T<n>.md` | one self-contained spec per Task, passed with `--spec-file` |
| `docs/STATUS.md` | board: task · agent · state · branch · evidence · blockers (coordinator updates) |
| `docs/DECISIONS.md` | every product/tech decision, incl. ones the owner makes in a worker chat |
| `packages/shared` | API contract, versioned; changes only via coordinator (`ask`) |

### Spec template (Definition of Done)
Goal · owned paths · do-not-touch paths · contract version · inputs/mocks · acceptance commands · evidence to report · out of scope · constraints (English copy, no secrets, attribution, Seeker rules).

### Evidence standard
Typecheck + lint + tests pass (paste output) · UI screenshots in `docs/evidence/T<n>/` · MWA: screenshot/recording of Fake Wallet connect + sign · `/scan`: eval table on the photo set · data scripts: row counts + sample rows.

### Review protocol
Reviewer = other provider, started on the builder's branch with a review spec (contract adherence, secrets, English copy, attribution, error/empty/loading states, Seeker rules) → findings list → builder fixes → **max 2 rounds** → coordinator squash-merges to main → dependents unblock. Unresolved after 2 rounds → coordinator decides or escalates to owner.

### Owner chatting directly with workers
Allowed (workers are `--keep-open`). Rule: any scope/decision change made in a worker chat is written by that worker to `docs/DECISIONS.md` and sent to the coordinator, so the plan and other workers stay in sync.

### Phase 1 slot plan (4 at once)
| Slot | Task | Agent |
|---|---|---|
| 1 | T1 mobile shell + MWA | Codex |
| 2 | T3 `/scan` logic + prompt | Codex |
| 3 | pilot: mock fixtures → then T2 proxy core (contract + samples given; Codex reviews) | DeepSeek flash |
| 4 | T4 data builders + brand→ticker table + `/scan` eval set draft | DeepSeek flash |
(Updated 7 Dec after provider tiers; `/scan` competition dropped.)

### Failure handling
Orca escalation (`lost`/`exited`) → inspect, then retry or reassign. A Task stuck past its time box or failing review twice → reassign to the other provider (`--retry-of`). Provider rate-limited → pause its slots, shift work to the other provider.

### Security
`.env` gitignored + pre-commit check blocking keys · reviewer checks every diff for secrets · T11: scan repo + git history + APK strings before the repo goes public (gate G3).

### Rhythm
Morning: coordinator posts the day plan in `STATUS.md`. Evening: short summary to the owner (outcome · evidence · blockers). Gates G1–G4 as above.

## Provider tiers (7 Dec) — P2 = cheap model
Wiring found 7 Dec: `orca agent installed` → claude, pi, omp, codex. **Pi** already lists DeepSeek through the owner's `opencode-go` provider:
`--agent pi --model opencode-go/deepseek-v4.1-flash --effort low|high|max` (also `deepseek-v4-flash`, `deepseek-v4-pro`). Same provider has other cheap fallbacks (e.g. `glm-5.3-flash`, `qwen3.8-flash`, `mimo-v2.6-flash`, `kimi-k2.7-code`). `dsh` and `opencode` CLIs are not installed (not needed). Confirm with the pilot Task that Pi + this model completes a Task and reports via Orca.
**Decision 7 Dec: volume tier runs on Pi with the owner's own custom endpoint** (config in `~/.pi/agent/models.json`, key via a Windows environment variable referenced as `$VAR`, Orca restarted after setting it). Endpoint: `https://api.surplusintelligence.ai/v1` (OpenAI-compatible, 556 models listed at `/v1/models`). Configured in `C:\Users\nabotz\.pi\agent\models.json` as provider **`surplus`**: **only** `surplus/deepseek-v4.1-flash-1017` (1M ctx, $0.15 in / $0.71 out / $0.0051 cache per 1M, tools, efforts none/low/high/max) — owner decision 7 Dec: no other model for the volume tier. Verified 7 Dec: Pi + Orca list `surplus/deepseek-v4.1-flash-1017` (efforts off/low/high/max), `pi auth check` = ready. Tool calls: without compat the model leaked raw DeepSeek DSML tool markup as text; with provider `compat` `{supportsDeveloperRole:false, supportsStrictMode:false, supportsStore:false}` → **7/7 tool-use trials passed** (5 read, 2 write). Raw endpoint tool calls work in OpenAI and Anthropic formats, streaming and non-streaming. Watch for DSML text in worker output; if it returns, it's the first thing to check.
Key stored by Pi itself: `/login` → `surplus` → saved in `~/.pi/agent/auth.json` (no `apiKey` in models.json, no env var, no Orca restart; only Pi reads it, other agents don't inherit it).
Safety: Pi workers run on a third-party reseller → they get **no `.env`** in their worktrees; anything that needs the Coingecko key (e.g. running data scripts) is executed by Codex or the coordinator. AGENTS.md: never read or print `.env`. No fallback model (owner: only deepseek-v4.1-flash-1017). OMP (v18.0.9) not used for now (no model catalog configured in Orca).
| Tier | Agent | Work |
|---|---|---|
| Coordinator | Claude | contract, specs, Figma design + theme, merges, gates |
| Critical | Codex | T1 mobile shell + MWA, T6 buy flow (Jupiter, Token-2022, MWA sign), T3 `/scan` logic + prompt, Jar logic, integration debugging, deep reviews |
| Volume | DeepSeek flash | T4 data builders, mock fixtures, brand→company→ticker table (auto-validated against Coingecko catalog), `/scan` eval photo set draft, screens from mockups once shell + theme exist, UI copy, tests, README/docs/dApp Store text, lint/format cleanup, checklist reviews |
Reviews: DeepSeek work → deep review by Codex. Codex work → checklist review by DeepSeek + automated tests. `/scan` competition dropped.
Cheap-model safeguards: pilot with one small Task first (mock fixtures) to confirm it follows specs and reports via Orca; specs include concrete examples; real (public, key-free) API samples copied to `docs/samples/`.

## Open questions
Concurrency cap · provider per module · who merges (coordinator after review vs owner approves each merge) · watch workers live or summaries only · which custom provider.
