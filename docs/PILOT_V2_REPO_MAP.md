# Vektor-State V2: Repo Map

| | |
|---|---|
| **Doc ID** | VS-PILOT-V2-MAP, revision 1 (5 Dec 2026) |
| **Read with** | `docs/PILOT_V2_SPEC.md` (behaviour), `AGENTS.md` (ownership) |
| **Rule** | The map wins on names and locations. The spec wins on behaviour. Anything not listed here needs owner approval first |

V2 is a **fresh domain on the existing plumbing.** The infrastructure that works stays; the domain is rebuilt from an empty folder by the owner.

---

## 1. Branching

- `main` is the trunk. V2 was merged into it on 5 Dec 2026; the last V1 state is the tag `v1-final`.
- One branch per ticket off `main`: `ticket/v2-<milestone>-<short-name>` (for example `ticket/v2-m1-assertion-log`). The `v2-` prefix keeps them apart from the V1 `ticket/m*` branches. Merge back through a pull request, so CI runs.
- Never commit straight to `main`.

---

## 2. Keep, change, delete

### 2.1 Keep as is

| Path | Why |
|---|---|
| `src/lib/money.ts` + `src/__tests__/unit/testMoney.ts` | Integer cents, `parseCents`; tested |
| `src/lib/errors.ts` | Error types |
| `src/lib/prisma.ts` | Prisma 7 client with the pg adapter |
| `src/lib/utils.ts` | UI class helper |
| `jest.config.mjs`, `playwright.config.ts`, `eslint.config.mjs`, `tsconfig.json`, `.github/workflows/ci-workflow.yml` | Tooling and CI |
| `src/__mocks__/emptyMock.ts`, `src/global.d.ts` | Test and type plumbing |
| `src/app/layout.tsx`, `src/app/globals.css`, `public/` | App shell |

### 2.2 Keep and change

| Path | Change |
|---|---|
| `src/proxy.ts` | Keep the Upstash rate limiting. Replace Auth.js session checks with Better Auth's. Next.js 16 runs `proxy.ts` on Node, so the edge/Node auth config split goes away |
| `prisma/schema.prisma` | Replace V1 models with the V2 schema (§4). Generator `runtime` changes from `vercel-edge` to the Node default |
| `src/services/ai/aiInsights.ts` | Becomes `src/services/ai/narrator.ts`. Model provider must run inference in Australia (§6, owner approval) |
| `src/services/ai/forecastOutputTrimmer.ts` | Becomes the narrator's input builder: engine output only, no raw descriptions or demographics |
| `src/app/page.tsx` | Replaced by the V2 app UI |
| `package.json` | Dependency changes in §6 |

### 2.3 Delete (M0)

| Path | Why |
|---|---|
| `src/domain/**` and their tests (`testCalculate*`, `testComputeForecast`, `testTimelineGenerator`, `testInflowGenerator`, `testRecurrenceGenerator`, `testMagicMonth`, `testHelpers`) | V2 domain is rebuilt from scratch by the owner |
| `src/services/data/**`, `src/services/teaser/**`, `src/services/ai/system-prompt.md` | V1 services |
| `src/app/api/{draft,forecast,insights,onboarding,teaser}/` | V1 routes |
| `src/app/api/auth/[...nextauth]/`, `src/lib/auth.ts`, `src/lib/auth.config.ts` | Replaced by Better Auth |
| `src/store/useSplurgeStore.ts` | V1 client store |
| `src/__tests__/scenarios/*.sh`, `src/__tests__/integration/proxy.spec.ts` | V1 scenario scripts; the proxy test is rewritten for Better Auth in M1 |
| `test-results/` | Generated output; add to `.gitignore` |
| `tsconfig.tsbuildinfo` | Generated; add to `.gitignore` |

### 2.4 Archive (M0)

Move to `docs/archive/v1/`: `PILOT_V1_SPEC.md`, `PILOT_V1_REPO_MAP.md`, `ADAPTATION.md`, `DATA_SOURCES.md`, `QUESTIONS.md` (replaced by a fresh one), `Dual-memory.md`, `Dual-archmem.png`, `long-term management.png`, `TECHNICAL.md`. Rewrite `README.md` for V2 in M0.

---

## 3. Folder layout

```
src/
  domain/                     PURE: no Prisma, env, network or new Date()
    types/                    primitives and shared types (Zod schemas + inferred types)
      primitives.ts           Flow, FlowVersion, OneOff, Stock, Constraint
      goals.ts                Goal, FlexType, GoalStatus
      events.ts               Event, Effect, Scenario
      plan.ts                 Option, Plan, BankAction, SacrificeGroup
      mode.ts                 Mode, ModeState
    dates/                    Sydney calendar dates, offsets from anchors, schedule expansion
    schedule/                 expand a flow version into dated occurrences (month-end safe)
    simulator/                daily simulation, floor and timing checks, steady-state check
    modes/                    mode classification and transitions (hysteresis)
    options/                  candidate enumeration, ranking, sacrifice grouping
    rules/                    funding order, drawdown order, unallocated, reserve tiers
    validator/                independent invariant checks on any plan
    playbook/                 loading and applying playbook entries (effects from answers)
    attribution/              forecast-error labelling
    projections/              derive current state from assertions (pure fold)
    config.ts                 all defaults (floor weeks, tiers, thresholds, lead times)
  services/
    ingestion/
      biza/                   bootstrap and daily sync client
      uploads/                CSV/XLSX bank adapters, PDF extraction + reconcile
      normalise.ts, dedupe.ts, transferPairing.ts, categorise.ts, regimeBreaks.ts
    persistence/              append to logs, read projections (Prisma lives only here)
    jobs/                     bootstrap job, daily sync, tripwire runner
    ai/
      intake.ts               words → proposed fact (schema-validated)
      narrator.ts             engine output → plain words
      numberGuard.ts          every number in narration must match engine output
      tools.ts                read-only query tools for the LLM
    notifications/            email, web push
    hints/                    wallet webhook, matching, expiry
    crypto/                   per-member keys, envelope encryption, key destruction
  app/
    api/auth/[...all]/        Better Auth handler
    api/...                   command routes (writes) and query routes (reads)
    (ui routes)
  lib/                        money.ts, errors.ts, prisma.ts, utils.ts, auth.ts (Better Auth)
docs/
  PILOT_V2_SPEC.md, PILOT_V2_REPO_MAP.md, QUESTIONS.md, LEARNING_LOG.md
  decisions/                  accepted decision records (0001 = V2 baseline), append-only
  proposals/                  trade-off discussions; no authority until accepted
  playbook/                   one JSON or YAML file per event type, versioned, with sources
  fixtures/                   golden scenario inputs and expected outputs (G7–G10)
  archive/v1/
```

---

## 4. Prisma schema (V2)

No production data exists and the old migrations are already deleted, so M1 creates one clean initial migration (`v2_init`). `prisma db push` is not used.

| Model | Purpose | Append-only? |
|---|---|---|
| Better Auth models (`user`, `session`, `account`, `verification`, `passkey`) | Generated by Better Auth for Prisma | Managed by Better Auth |
| `Member` | Engine identity linked 1:1 to the auth user; pseudonymous | No |
| `Household`, `HouseholdMembership`, `Invite` | Households, roles, invites | No |
| `MemberKey` | Wrapped per-member data key for crypto-shredding | No |
| `BankAccount` | A member's real account (never `Account`: that name belongs to auth) | No |
| `DataConnection` | Biza consent reference, status, last sync; secrets encrypted | No |
| `IngestBatch` | One bootstrap, sync or upload run, with coverage | Yes |
| `Transaction` | Transaction log | **Yes** |
| `Assertion` | Assertion log: kind, subject, payload, validFrom, validTo, recordedAt, supersedes, causeEventId, confirmedBy | **Yes** |
| `Plan` | Adopted plans with the assertion versions used and bank actions | **Yes** |
| `CheckIn` | Payday check-ins | Yes |
| `Hint` | Wallet hints | No (status changes) |
| `Category`, `CategoryRule` | Categorisation | No |
| `PushSubscription` | Web push endpoints | No |
| `AuditEvent` | Who did what, when | **Yes** |
| Projection tables (`FlowProjection`, `FlowVersionProjection`, `StockProjection`, `GoalProjection`, `EventProjection`, `ModeState`) | Current state, rebuildable from the logs at any time | Rebuilt, never hand-edited |

Rules:

- Money columns are `Int` cents. Foreign amounts add `currency` and a rate range.
- Dates are `@db.Date` for calendar dates; `DateTime` only for recorded-at times.
- No column for name, gender, age, date of birth or location on `Member` (spec T12).
- No BSB or account numbers anywhere.

---

## 5. Names

| Concept | Identifier | Never |
|---|---|---|
| Floor | `floorCents`, `config.floorWeeks` | `buffer` |
| Reserve | `reserve`, `ReserveTier` | `buffer`, `vault` |
| Held | `held` (stock kind `HELD`) | mixing with reserve |
| Envelope | `Stock` with an `accountId` | |
| Bank or card account | `BankAccount` | `Account` (Better Auth) |
| Flow and versions | `Flow`, `FlowVersion` | V1 `Commitment`, `Baseline`, `Inflow` |
| Goal flex type | `FlexType = "DATE_FIXED" \| "AMOUNT_FIXED" \| "FLEXIBLE"` | |
| Mode | `Mode = "NORMAL" \| "CONSTRAINED" \| "TRIAGE"` | V1 `planStatus` |
| Scenario vs option | `Scenario`, `Option` | using one for the other |
| Today | `asOf` (argument) | `new Date()` in `src/domain` |

All defaults live in `src/domain/config.ts`.

---

## 6. Dependencies

| Change | Status |
|---|---|
| Add `better-auth`, `@better-auth/passkey` | Approved (T11) |
| Remove `next-auth`, `@auth/prisma-adapter` | Approved |
| Email sending service (sign-in codes, notifications) | **Owner to choose** before M1 (sign-in codes need it) |
| Web push library | **Owner to choose** at M6 |
| Background job runner (bootstrap, daily sync, tripwires) | **Owner to choose** at M2 |
| LLM provider with inference in Australia | **Owner to confirm** before M5. The current `@ai-sdk/google` Gemini API does not let you pin the region; an Australian-region provider is needed (T7) |
| Keep `zod`, `ai`, `@upstash/ratelimit`, `@upstash/redis`, `@prisma/*`, `pg`, `fast-check` | — |
| Remove `zustand` if the V2 UI doesn't need it | Decide in M2 |

No other new dependency without owner approval.

---

## 7. Fixes carried from V1 into V2 tickets

| V1 fix | V2 home |
|---|---|
| F1 month-end stepping (31 Jan + 1 month ≠ 3 Mar) | `src/domain/schedule/` rewrite (Red) |
| F2 Sydney "today" | `src/domain/dates/` + a single `sydneyToday()` in services (Red) |
| F4 integer cents | Done on `main`; carried over |
| F5 migration reset | `v2_init` migration (M1) |
| F6 Google sign-in defaults | Superseded by Better Auth (M1) |
| F7 per-cycle attachment, F3/F10 safe amount and stub | Superseded by the simulator (M3) |

---

## 8. Do not create

- An `/api/mcp` route or MCP server.
- Personal inflation, CPI or macro data code.
- Any model or field for demographics.
- Any code that moves money, stores card numbers, or holds customer funds.
- Product recommendation copy, affiliate links.
- New top-level folders outside §3.

---

## 9. Milestone notes

| Milestone | Repo work |
|---|---|
| M0 | Delete §2.3; archive §2.4; new `README.md`, `QUESTIONS.md`, `LEARNING_LOG.md`; CI green with an empty `src/domain` |
| M1 | Better Auth + passkeys + emailed codes; V2 schema and `v2_init`; persistence layer; projections fold; crypto keys |
| M2 | Upload adapters; Biza client (sandbox first); bootstrap job; money map UI |
| M3 | Simulator; fixtures in `docs/fixtures/`; golden scenarios as tests |
| M4 | Modes, options, validator |
| M5 | Playbook data; intake forms; LLM intake and narrator; number guard |
| M6 | Jobs; notifications; check-ins; alerts; attribution |
| M7 | Invites and visibility |
| M8 | Wallet webhook and Shortcut |
| M9 | Pilot launch checklist |
