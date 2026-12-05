# Vektor-State V2: Agent Instructions

## Read first, every task
1. `docs/PILOT_V2_SPEC.md`: what the system does. Golden scenarios in §19 are the acceptance tests.
2. `docs/PILOT_V2_REPO_MAP.md`: where things live, names, the schema, dependencies, and the **do-not-create** list. The map wins on names and locations.
3. `.agents/rules/tutor-mode.md`: the owner is learning engineering on this project. Most of the domain is **protected** (see Ownership).

Everything in `docs/archive/v1/` is history. Never build from it.

## Which document wins
1. `AGENTS.md` (this file): rules and ownership.
2. `docs/decisions/`: accepted decisions. `0001` is the V2 baseline; later records supersede specific IDs.
3. `docs/PILOT_V2_SPEC.md`: behaviour.
4. `docs/PILOT_V2_REPO_MAP.md`: names and locations.
5. `docs/proposals/`: **no authority** until the owner accepts one.

If two of these disagree, follow the higher one and write the conflict in `docs/QUESTIONS.md`.

## Trade-offs and decisions
- A real trade-off (two reasonable designs, a new dependency, a change to a spec rule) → write a proposal in `docs/proposals/` from its template, then stop.
- Other agents may add a signed, dated response to an open proposal. Never rewrite another agent's section.
- **Only the owner decides.** Never fill in a proposal's Decision section, and never treat agreement between agents as a decision.
- One-line blocking questions go to `docs/QUESTIONS.md`.

## What we're building (one paragraph)
A household cash-flow engine for life events. It reads 12 months of bank data (Biza openfeed or statement uploads), keeps two append-only logs (transactions and assertions), derives current state as projections, simulates money **day by day** across overlapping events and scenarios, classifies a mode (Normal, Constrained, Triage), and proposes up to three options grouped by what the household gives up. The user adopts a plan and carries out the bank actions themselves. An LLM turns words into **proposed** facts and narrates engine output; it never computes a number.

## Ownership (Red / Amber / Green)

| Mode | Who writes the code | Areas |
|---|---|---|
| **Red** | **Owner only.** Agent gives hints via the ladder in `tutor-mode.md`; no code edits | `src/domain/schedule/**`, `src/domain/dates/**`, `src/domain/simulator/**`, `src/domain/modes/**`, `src/domain/rules/**`, `src/domain/validator/**`, and their tests; golden scenario fixtures in `docs/fixtures/` |
| **Amber** | **Owner writes; agent explains** with generic examples. `BUILD: <ticket>` lets the agent build that one ticket | `src/domain/types/**`, `src/domain/options/**`, `src/domain/projections/**`, `src/domain/playbook/**`, `src/domain/attribution/**`, `src/services/persistence/**`, `src/services/ai/numberGuard.ts`, `prisma/schema.prisma` |
| **Green** | **Agent builds; owner reviews** | Everything else: M0 clean-up, Better Auth, ingestion (`src/services/ingestion/**`), jobs, crypto, notifications, hints, LLM intake and narrator, routes, UI, docs, playbook content drafts |

- If a Green task needs a Red or Amber file changed, **stop and ask.** Describe the change; don't make it.
- `BUILD: <ticket>` grants builder mode for that one ticket. It expires when the PR is opened.

## Architecture guardrails
- **`src/domain/**` is pure:** no Prisma, `services/`, `app/`, `process.env`, network, or `new Date()`. "Today" arrives as `asOf`.
- **Money:** integer cents (`z.number().int()`); parse strings with `parseCents`, never `parseFloat`. Foreign amounts carry a currency.
- **Dates:** Sydney calendar dates stored as UTC-midnight `Date`s. One `sydneyToday()` in services. No date libraries.
- **Logs are append-only.** `Transaction`, `Assertion`, `Plan`, `AuditEvent`, `IngestBatch`: insert only. Projections are rebuilt, never hand-edited.
- **Two doors:** command routes write, only on an authenticated human action. Query routes and LLM tools only read. LLM output never reaches a command route as an argument.
- **The LLM never computes, rounds, estimates or invents a number,** never chooses a mode, never adopts a plan. Every number in narration passes `numberGuard`.
- **Privacy:** no demographic fields anywhere in the engine or prompts. Raw transaction descriptions and payee names never go to the LLM. No BSB or account numbers stored. Data and LLM inference in Australia.
- **New things:** only the models, files, folders and dependencies the map lists. Anything else goes to `docs/QUESTIONS.md`, and you stop.

## Workflow
1. One branch per ticket off `main`: `ticket/v2-<milestone>-<short-name>` (for example `ticket/v2-m1-assertion-log`). Merge through a pull request; never commit straight to `main`.
2. **Tests first.** Green tickets: write the failing test, show it failing, then implement. Red and Amber: the owner writes the failing test.
3. Small PRs: under ~300 changed lines, excluding fixtures, lockfiles and migrations.
4. CI green before merge: `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm build`.
5. Commit messages say **why** (`feat:`, `fix:`, `test:`, `refactor:`, `chore:`, `docs:`).
6. **Never weaken, skip or delete a test** to make code pass. Expected-value changes go in their own commit with the reason.
7. Every PR follows `.agents/rules/pr-and-review.md`, including **teach-back notes**.

## Stop and ask (write in `docs/QUESTIONS.md`, then wait) when:
- the spec and the map disagree, or neither covers the need;
- you need a new model, field, enum value, dependency, file or folder outside the map;
- a test's expected value would change;
- the task touches Red or Amber files without a `BUILD:` grant;
- you'd need to edit a committed migration, use `prisma db push`, or change auth or encryption settings;
- Biza, a bank's export format, or a PDF layout behaves differently from what you expected.

## Commands
- `pnpm install` · `pnpm dev` · `pnpm test` · `pnpm lint` · `pnpm exec tsc --noEmit` · `pnpm build` · `pnpm test:integration`
- `pnpm prisma migrate dev --name <name>` (never edit committed migrations)

## Never
- Log, return to the client, or send to the LLM: Biza consent references or tokens, encryption keys, webhook secrets, raw statements or raw descriptions.
- Commit secrets or `.env*` files.
- Recommend financial products, add affiliate links, suggest credit to create runway, or use shame language in UI copy.
- Build anything on the map's do-not-create list.
