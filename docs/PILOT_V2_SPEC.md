# Vektor-State V2: Pilot Specification

| | |
|---|---|
| **Doc ID** | VS-PILOT-V2-SPEC, revision 1 (5 Dec 2026) |
| **Owner** | Vivek |
| **Read with** | `docs/PILOT_V2_REPO_MAP.md` (where things live, names), `AGENTS.md` (who builds what) |
| **Supersedes** | Everything in `docs/archive/v1/` |
| **Decision IDs** | D, R, E, T numbers refer to `docs/decisions/0001-v2-design-baseline.md`. Later decision records may supersede them; this spec is updated in the same PR |

---

## 0. How to use this spec

- **This spec says what the system does.** The repo map says where code lives and what it is called. If they disagree, stop and write the question in `docs/QUESTIONS.md`.
- **Numbers marked *default* are parameters.** They live in one config module (repo map §5), never inline.
- **The golden scenarios in §19 are the acceptance tests.** A milestone is done when its scenarios pass.
- **Anything not in this spec is out of scope.** §17 lists what is deliberately out.

---

## 1. The product in one paragraph

Vektor helps a household get through life events without a cash crunch. It reads 12 months of the household's bank data, builds a map of how their money actually moves, and keeps that map current from a daily bank feed. When something happens, or is about to (a redundancy, a baby, a build running late, an accident), the user tells Vektor in plain words. Vektor turns that into facts, simulates the household's money day by day across overlapping events and scenarios, and proposes up to three plans that differ in what the household gives up. The user chooses; Vektor tells them exactly which transfers to set up or pause in their bank, then watches for the moment the plan needs to change.

**The moat:** answering "what happens to us, and what should we do?" when **several events overlap**, using the household's own state, continuously. That answer comes from the deterministic engine. The LLM only turns words into proposed facts and explains the engine's results.

**The user is the only actuator.** Vektor never moves money. Every plan ends in bank actions the user carries out.

---

## 2. Architecture

### 2.1 The loop

```
   INTAKE                STATE                    ENGINE                       USER
 ┌───────────┐     ┌──────────────────┐     ┌─────────────────────┐     ┌───────────────┐
 │ Bank feed │     │ Transaction log  │     │ Simulate (daily)    │     │ Confirm facts │
 │ Uploads   │────▶│ Assertion log    │────▶│ Check floor/timing  │────▶│ Choose option │
 │ Events    │     │   (bitemporal)   │     │ Classify mode       │     │ Do bank       │
 │ Check-ins │     │ Projections:     │     │ Generate options    │     │   actions     │
 │ Wallet    │     │  flows, stocks,  │     │ Steady-state check  │     └───────┬───────┘
 │  hints    │     │  goals, events,  │     └─────────────────────┘             │
 └───────────┘     │  plans, mode     │                ▲                         │
       ▲           └──────────────────┘                │       MONITOR           │
       │                    ▲                    ┌─────┴──────────────────┐      │
       └────────────────────┴────────────────────│ Check-ins, tripwires,  │◀─────┘
                                                 │ missed-obligation      │
                                                 │ alerts, attribution    │
                                                 └────────────────────────┘
```

### 2.2 Two doors into the system

| Door | What goes through it | Rule |
|---|---|---|
| **Command** | Anything that writes: confirming a fact, adopting a plan, uploading a statement, inviting a member | Only on an authenticated human action. LLM output never reaches a command as an argument |
| **Query** | Reads of state, forecasts and options, for the UI and for the LLM's tools | Read-only. The LLM's tools live here |

### 2.3 Layers

| Layer | Folder | Rule |
|---|---|---|
| **Domain** | `src/domain/**` | Pure TypeScript. No Prisma, network, `process.env` or `new Date()`. "Today" arrives as `asOf` |
| **Services** | `src/services/**` | Ingestion, persistence, LLM, notifications, jobs |
| **App** | `src/app/**` | Routes and UI |

### 2.4 Where the LLM is allowed

1. **Intake:** turns what the user says into a *proposed* fact in a fixed schema. The user confirms before it becomes a fact.
2. **Narration:** explains engine output. Every number it writes is checked by the number guard against engine output.
3. **Categorising unknown merchants** in batches, after rules have run.
4. **Later (not in the pilot):** proposing levers outside the engine's vocabulary (a payment plan, a hardship arrangement), as schema-validated strategies the engine then evaluates.

The LLM **never** computes, rounds or estimates a number, chooses a mode, or adopts a plan.

---

## 3. Glossary (canonical names)

Use these words in code, UI and prompts. The repo map lists the identifiers.

| Term | Meaning |
|---|---|
| **Member** | One person with their own login, consent and ledger |
| **Household** | Members who share some envelopes and goals |
| **Account** | A real bank or card account belonging to a member |
| **Envelope** | A logical pot of money inside an account: reserve, Held, a goal pot, fun money, unallocated. Envelopes in one account always add up to its balance |
| **Flow** | A recurring movement of money (pay, rent, a remittance, a minimum repayment) |
| **Flow version** | One period of a flow: amount (or range), frequency, valid from and to, and exactly one cause |
| **One-off** | A single cost or inflow with an amount (or range) and a date (or range) |
| **Stock** | A balance with a purpose. A **liability** is a stock with a negative balance, a rate, a currency, a linked minimum-repayment flow and, for construction loans, a draw schedule |
| **Constraint** | A rule the plan must satisfy: an invariant or a non-negotiable |
| **Invariant** | A system rule nobody can change (§7.1) |
| **Non-negotiable** | A flow the user marks as untouchable (a remittance, kids' activities). Only the user relaxes it |
| **Obligation** | A flow fixed in amount and date: rent, bills, minimum repayments. Never traded off |
| **Goal** | Something the user is saving for, with a flex type: date-fixed, amount-fixed or flexible |
| **Floor** | The lowest the household's unearmarked liquid money may ever fall. Default: 2 weeks of essentials |
| **Reserve** | The emergency envelope, targeted in tiers of 4, 8 and 12 weeks of essentials |
| **Held** | A temporary envelope created by an event (a redundancy payout), with a release condition. Never mixed with the reserve |
| **Essentials** | Rent or mortgage, groceries, bills, transport, phone, childcare. Not non-negotiables |
| **Event** | A cause: something that happened or will happen. The engine never reads events, only their effects |
| **Effect** | A change to items caused by an event: a new flow version, a one-off, a stock change |
| **Playbook** | Versioned data: for each event type, the questions to ask, default effects, alternative translations, goals to suggest, checklist items, sources |
| **Scenario** | An uncertain outcome (job found in 1, 3 or 6 months). Things that happen *to* the user |
| **Option** | A plan the user can choose. Things the user *does* |
| **Mode** | Normal, Constrained or Triage (§9) |
| **Assertion** | A fact as recorded: what is true, from when to when, recorded when |
| **Projection** | Current state derived from the logs. Never edited directly |
| **Bootstrap** | The first 12-month read that builds the initial state |
| **Hint** | A wallet event (an Apple Pay tap) that is not yet a bank transaction |

**Never** use "buffer" in V2 code or copy. V1 used it for the floor; users use it for the reserve. Use **floor** or **reserve**.

---

## 4. Data model

### 4.1 Principles

- **Two append-only logs are the source of truth** (T1):
  - the **transaction log**: what the money did, from feeds, uploads and manual entries;
  - the **assertion log**: facts, confirmations, corrections, plan adoptions, mode changes.
- **Current state is a query over the logs** (projections). Nothing in a projection is edited by hand; it is re-derived (D7).
- **Every assertion carries two times** (T2): *valid time* (when it is true) and *recorded time* (when Vektor learned it). Corrections and changes are different kinds of append.
- **Every plan records the assertion versions it was computed from** (T3), so any plan can be replayed exactly.
- **Per-member ledgers** (D12). Each member's transactions and accounts belong to them. The household view shows only what members share (D21).
- **Money is integer cents** in AUD; foreign-currency amounts carry their currency and convert at a rate range (D20).
- **Dates** are calendar dates in Australia/Sydney, stored as UTC-midnight `Date`s. Feed timestamps convert through one helper.

### 4.2 Entities

| Entity | Key fields | Notes |
|---|---|---|
| Member | id, household memberships, auth identity | No name, gender, age or location used by the engine (T12) |
| Household | id, members, shared envelope and goal ids | Invite and leave rules in §15.2 |
| Account | id, member, institution, kind (transaction, savings, card, loan, offset), source (feed, upload, manual) | Never store BSB or account numbers |
| Transaction | id, account, date, amount, description (raw, private), merchant (normalised), category, status (pending, posted), source, ingest batch | Append-only. Raw description never leaves the server |
| Assertion | id, member or household, kind, subject, payload, validFrom, validTo, recordedAt, supersedes, cause (event id), confirmedBy | Append-only |
| Event | id, type, anchor (date or range), member scope, playbook version, status (planned, active, ended) | Projection of assertions |
| Flow and FlowVersion | flow id, versions: amount or range, currency, frequency, validFrom, validTo, account, classification (essential, obligation, non-negotiable, discretionary), cause | Projection |
| Stock | id, kind (reserve, Held, goal pot, fun, unallocated, liability, other asset), account, balance, rate, currency, linked flow, draw schedule, release condition | Projection; envelope = stock inside an account |
| Goal | id, amount, date, flex type, priority, status (draft, active, at-risk, paused, met, expired, abandoned), funding envelope | Projection |
| Plan | id, assertion versions used, option chosen, bank actions, forecast summary, adopted at, adopted by | Append-only |
| ModeState | mode, entered at, reason, exit conditions, frozen reserve tier | Stored, not recomputed (E6) |
| CheckIn | id, date, balances confirmed, items confirmed | |
| Hint | id, member, merchant, amount, received at, matched transaction, expires at | §5.6 |
| AuditEvent | id, actor, action, at | Append-only |

### 4.3 Deletion

Each member's data is encrypted under a per-member key. Deleting a member's data, or CDR consent ending, destroys the key, so the append-only history becomes unreadable (crypto-shredding, T5). Data is hosted in Australia only, and LLM inference also runs in Australia (T6, T7).

---

## 5. Ingestion

### 5.1 Sources (T8)

| Source | Role |
|---|---|
| **Biza openfeed** | Primary connected source. Consent is handled by Biza. Daily sync after bootstrap. Confirm Biza's terms in writing before real households connect |
| **Statement uploads** | A first-class choice at sign-up, not only a fallback. CSV and XLSX through bank adapters; PDF through LLM extraction gated by reconciliation (§5.3) |
| **Manual entry** | Cash spending, items the feed can't see |
| **Wallet hints** | Apple Pay taps via a Shortcuts automation (§5.6). Last pilot milestone |
| **Redbark** | The owner's own development and testing only |

### 5.2 Bootstrap (T9)

1. Pull 12 months of history per account. Runs as a **background job** with progress shown to the user, never inside a web request.
2. Normalise, deduplicate (pending vs posted, overlapping uploads), and pair transfers between the member's own accounts so they never count as spending.
3. Categorise: rules first; the LLM only for merchants the rules don't know, in batches, with descriptions stripped of payee names (T12).
4. Detect recurring flows (pay, split pay, rent, bills, subscriptions, remittances, minimum repayments) and **past regime breaks** (income step changes, a new recurring cost). Use only data after the last break as the baseline.
5. Record **coverage**: which accounts, over what span, from which source. Plans carry it as a confidence note ("we can see 2 of your 3 accounts").
6. The user confirms the money map, at most 5 confirmations per session.

After bootstrap the engine never reads raw history again; it works from flows and projections.

### 5.3 Upload rules

- Money is parsed from strings into integer cents, never through floating point.
- A PDF statement is accepted only if the extracted rows reconcile exactly: opening balance + the sum of rows = closing balance. Extracted rows need the user's confirmation before import.
- Re-uploading an overlapping period never duplicates transactions.

### 5.4 Daily sync

A scheduled job pulls new feed transactions each morning. New data triggers an engine run (E21). Posted transactions replace their pending versions.

### 5.5 Matching (E2)

Every new transaction or declared fact is checked against existing facts, with three outcomes:

| Outcome | Meaning | Action |
|---|---|---|
| **New** | Nothing matches | Append |
| **Correction** | It replaces an earlier version of the same fact | Append a superseding version |
| **Match** | It is the realisation of something already declared (declared leave, then the income drop) | Link it; record the forecast error |

### 5.6 Wallet hints (T10)

- Vektor provides a ready-made iPhone Shortcuts automation. On each Apple Pay tap it sends merchant and amount to a private per-member webhook URL (a secret token in the URL, revocable).
- A hint updates envelope balances immediately ("fun money: $120 left").
- When the bank transaction arrives, the hint is matched and dropped. Unmatched hints expire after a set time (*default* 5 days).
- Hints are never the source of truth. iPhone only.

---

## 6. Money map

The first moment of value. From the bootstrap it shows:

- accounts and the job each one does;
- flows each fortnight: income (including split pay and two-step paydays), obligations, non-negotiables, discretionary spending by category;
- the card's position: billed amount and due date, unbilled spending;
- **slack**: income minus obligations and non-negotiables, each fortnight;
- **cushion**: slack minus savings transfers and normal discretionary spending;
- **runway**: how long the reserve covers essentials;
- **crunch days**: days in the past 12 months when unearmarked money was below the floor.

---

## 7. Rules

### 7.1 System invariants (R2)

1. The floor is never breached by a plan Vektor recommends.
2. Essentials are always covered before anything else.
3. No plan ever says "spend nothing".
4. No plan uses credit to create runway.

The compiler reads invariants and never writes them. A **separate validator** checks every plan before it is shown and rejects any violation.

### 7.2 Floor and per-account timing (E17)

| Check | Rule | Effect |
|---|---|---|
| **Floor (user level)** | The sum of unearmarked liquid envelopes stays at or above the floor every day. Fun money, goal pots, earmarked rent, trip money and Held do **not** count | Decides the mode |
| **Timing (per account)** | Every account with an outgoing payment can cover it on that day | A mechanical warning; never changes the mode |

Floor *default*: 2 weeks of essentials (R3, R16).

### 7.3 Reserve (R4, R10, R17)

- Targets in tiers of 4, 8 and 12 weeks of essentials. Meeting a tier closes that goal and re-opens it at the next.
- In Constrained, a reserve draw that takes it below 60% of the current tier needs explicit confirmation. In Triage, the reserve is the tool.
- The tier is **frozen** on entering Constrained or Triage.

### 7.4 Non-negotiables (R5)

Never changed by the compiler. They can be time-scoped. When infeasible, the user chooses which to relax.

### 7.5 Goals (R6, R7, R8)

- Everything is a goal or an obligation.
- Flex types: **date-fixed** (wedding, fixed-date trip), **amount-fixed** (house deposit), **flexible** (car, phone, laptop). A default per category; one tap to confirm.
- Lifecycle: draft → active → at-risk → (paused) → met · expired · abandoned. Met frees its contribution and triggers a re-plan. Money left in an expired goal becomes unallocated at the next run (R13).
- Priority rises as a deadline approaches; a new goal is checked for feasibility before it is accepted.
- A planned, chosen event creates a **funding goal** ahead of it: the money needed during the gap, minus income during it (D16).

### 7.6 Funding order (R20)

Surplus goes, by default, to:

1. reserve tier 1;
2. extra repayments on debt at 10% or more;
3. reserve tier 2;
4. goals, date-fixed first.

Minimum contributions to date-fixed goals continue throughout. The user can reorder; the engine shows what each order costs.

### 7.7 Drawdown order (R9, R11)

When money must come from somewhere, suggested in this order (the user can decline each step; decline moves to the next):

1. cut discretionary (the user states the amount; their history is shown beside it);
2. flexible goal pots;
3. amount-fixed goal pots;
4. date-fixed goal pots;
5. the reserve;
6. user non-negotiables (the user decides).

Essentials are never on the list. Other assets (shares) are mentioned only after goal pots and the reserve are exhausted: no computed amount, no choice of what to sell, a capital gains tax caution, and a referral to a tax accountant.

### 7.8 Unallocated money (R12, R14)

| Mode | Unallocated money goes to |
|---|---|
| Normal | The windfall rule, or the funding order |
| Constrained | Held |
| Triage | Restoring the floor and non-negotiables |

The windfall rule is asked the first time a windfall arises. For variable earners, income above their stated floor is a windfall.

### 7.9 Other rules

- **Possible inflows** (family payments, concessions) are excluded until the user confirms the amount; they are prompted at event intake (R15).
- **The fun envelope is strict:** when empty, the user waits for the next payday (R18).
- **A trigger the user states** (such as loneliness) only sizes the budget; nudges never mention it unless the user asks (R19).

---

## 8. Simulator

### 8.1 Inputs and outputs

- **Inputs:** flows and versions, one-offs, stocks, constraints, goals, scenarios, the current mode, `asOf`.
- **Outputs:** daily balance per envelope and account, floor and timing check results, the first breach date per scenario, goal completion dates, steady-state result.

### 8.2 Rules

- **Resolution:** balances are computed **day by day** (E21) for the forecast window. Beyond it, monthly steps for goal dates years away.
- **Forecast window:** at least 6 months, and always longer than the longest scenario bound (E9).
- **Ranges:** plan on the high value of every cost range and the low value of every income range. Quotes and actuals replace estimates.
- **Anchors:** event phases are offsets from an anchor date that can carry a range (D4). Simulate the range's ends.
- **Currency:** foreign-currency flows convert at a rate range; plan on the unfavourable end (D20).
- **Liabilities:** interest accrues on the balance; minimum repayment is an obligation; construction loans step up on their draw schedule, with draw dates as offsets from the build anchor.
- **Pure:** the simulator is a pure function. Same inputs, same outputs.
- **When it runs (E21):** an event declared or edited, a payday check-in, new feed data, a tripwire date. It never runs on a timer for its own sake.

### 8.3 Steady-state check (E11)

After any event run: take the first full cycle once all the event's phases have ended and no one-offs are open. Compute income − obligations − non-negotiables − stated discretionary − goal contributions. Positive: show the margin. Negative: flag a **structural deficit now**, with the levers that close it, each shown as its cost in time. Present it as a conditional future with its assumptions stated.

---

## 9. Modes (E6, E7, E8)

| Mode | Entered when | Engine behaviour | Exit |
|---|---|---|---|
| **Normal** | Everything feasible | Funds goals by the funding order; payday actions | — |
| **Constrained** | A goal becomes infeasible, or a breach is forecast beyond the triage threshold | Re-plans goals; offers up to 3 options; unallocated money goes to Held | Income restored, **4 stable pay cycles**, reserve at **60% or more** of the frozen tier |
| **Triage** | A breach of the floor or a non-negotiable is forecast sooner than the lead time of the slowest lever needed (*default* 2 fortnights) | Goal contributions frozen (balances kept); drawdown order; bank pause actions; scenarios; hardship view | Floor and non-negotiables restored and holding → Constrained |

- Mode is **stored state** with entry time, reason and exit conditions. The same balances can sit in different modes.
- **Lever lead times** (E16, *defaults*): pause a transfer, 1 day; cut discretionary, 1 day; hardship arrangement, 3 weeks; sell shares, 5 days plus tax.
- **Hardship view** (E12): what is covered until when, the gap, what can be deferred, and where to get help: National Debt Helpline (1800 007 007), Services Australia. Change the framing, never the truth.
- Only the engine changes modes.

---

## 10. Options (E4, E5, E14, E15)

1. **Candidates** = alternative translations of the events × lever settings (discretionary level, which pots to draw and in what order, which goals pause, Held and bridge sizes). Enumerate them; there are few enough.
2. **Verify:** simulate every candidate against every scenario. Discard any that breach an invariant or non-negotiable.
3. **Rank** by the objective: **minimum deviation from the adopted plan**, measured as days of goal delay, dollars of goal cut, discretionary cut a fortnight and reserve drawn. Weights default equal and are learned from the user's past choices.
4. **Group by sacrifice:** spending, a goal's date, a goal's amount, the reserve. Take the best in each group; show the top 3 groups.
5. **Counter-proposals:** the user can set lever values themselves; the engine evaluates them like any candidate.
6. **Floor breaches far out (E15):** a plan whose breach is months away may be adopted after a caution (the breach date shown, the acknowledgement recorded), with a tripwire that re-opens the plan at the earlier of the next check-in or the breach date minus the slowest lever's lead time.

---

## 11. Workflow

### 11.1 The eight stages

| Stage | Who | What |
|---|---|---|
| 1. Intake | User; LLM parses | What happened, to whom, when. The playbook's questions are asked, including the ones people forget |
| 2. Quantify | **User** | Amounts, ranges, dates, scenario bound (1, 3 or 6 months; *default* 6). Vektor never estimates a cost |
| 3. Simulate | Engine | Every candidate × every scenario |
| 4. Classify | Engine | Mode from time to breach |
| 5. Propose | Engine; LLM narrates | Up to 3 options, or the evaluation of a counter-proposal |
| 6. Decide | User(s) | Per the household's decision rules (§15.2) |
| 7. Commit | Engine | Append the fact, update projections, append the plan adoption, output bank actions |
| 8. Monitor | Engine | Open items, tripwires, scenario-bound check-ins, mode exit criteria |

### 11.2 Commit rules

- **Two confirmations (E1):** "is this event true?", then "do you adopt this plan?".
- **Order:** confirm the fact → append it → update projections → compute options as a proposal → user adopts → append the adoption.
- **Re-plan triggers (E3):** an event declared or edited; a phase boundary approaching; a scenario collapsing; a milestone met; a detected flow change (confirmed by the user); forecast error past a threshold. Changes below max($25, 10%) don't trigger a re-plan.
- **Bank actions:** every adopted plan lists the transfers to set up, change or pause, with dates.
- **Clustered events:** ask "anything else going on?" before re-planning; hold the re-plan while estimates are still open.
- **No reply (E10):** push, then email, then an in-app banner. Re-forecast on what is observed, never on the last assumption. Never adopt a plan without confirmation.

---

## 12. Events and the playbook

### 12.1 Event types (D8)

Seven types, each scoped to a member: **leave, income change, one-off big cost, recurring cost, new debt, housing change, new dependant**. Household change is a **router** to them (§12.4).

### 12.2 Playbook (D6, D19)

The playbook is **versioned data, not code**. Each entry answers 12 fields:

anchor · intake questions · flow versions · one-offs · stocks · liabilities · alternative translations · scenarios · goals to suggest · checklist items · end condition · sources.

The full content for all seven types is in **Appendix A**. Every plan records the playbook version it used. Every default cites its source.

### 12.3 Rules

- Effects keep a reference to their cause and are never edited by hand (D7).
- Bundles are offered together: "having a baby" = new dependant + leave + set-up one-offs.
- **Effects-first fallback:** for anything without a playbook entry, intake asks: did your income change? Is there a cost? Do you owe someone? Did who you share money with change? The cause is still recorded, as free text.

### 12.4 Household change routing

| What changed | Routes to |
|---|---|
| Partner loses their job, gets a rise, reduces hours | Income change, that member |
| Partner studies or takes leave | Leave |
| Partner joins | Member added (own consent), then housing change and shared flows |
| Separation | Member removed; shared stocks tagged and identified separately, **no default split** (D18); pointer to legal and family-relationship advice |
| A child arrives | New dependant + leave |
| A dependant leaves | Recurring costs end |

---

## 13. Monitoring

- **Payday check-in:** confirm balances; did rent, obligations and non-negotiables go out?
- **Missed-obligation alert (E19):** a declared obligation with no matching outflow by the day after payday is flagged that day.
- **Tripwires:** dated re-plans armed by plans (E15, open estimates).
- **Scenario-bound check-in:** before a scenario's bound expires ("still searching? extend to 6 months?").
- **Forecast-error attribution (E18):** every miss is labelled **behavioural** (the plan was right; the person did something different), **exogenous** (something the plan didn't know about) or **miscalibration** (the plan's own numbers were wrong). The engine proposes the label from evidence; the user confirms; wording stays neutral. Each label has its own response: support the plan, re-plan for the event, or fix the estimate.

---

## 14. The LLM

- Model and inference hosted in Australia (T7).
- Inputs are minimal: categories, amounts, dates, engine output. **Never** raw transaction descriptions, payee names or demographic fields (T12).
- Outputs are schema-validated (Zod). Intake produces *proposed* facts only.
- Every number in narration passes the number guard: it must match engine output exactly, or the narration is rejected.
- Tone: neutral, never shaming ("spent $200 more on fun than planned", not "overspent").

---

## 15. Auth, households and notifications

### 15.1 Login (T11)

- **Better Auth.**
- Sign up with Google, Microsoft or an emailed one-time code; then create a passkey.
- Every later sign-in uses the passkey.
- Recovery: an emailed code, then register a new passkey.
- Sign in with Apple comes with the native app (out of the pilot).

### 15.2 Households (D12, D21)

- A member invites another; the invitee signs up and consents separately.
- By default, only shared envelopes and goals are visible to other members. Personal accounts stay private unless shared.
- Anyone can leave or revoke sharing at any time, without the other's approval.
- Decisions: either member for their own money; both for shared stocks.

### 15.3 Notifications (E20)

Email plus web push from an installable web app. Native push later. Notifications fire on: mode changes, a forecast breach, a missed obligation, a tripwire, a scenario-bound check-in, a plan needing confirmation.

---

## 16. Privacy and compliance

- **Privacy Act:** collect only what the engine needs; no demographics; pseudonymous internal IDs; tell users plainly what is held.
- **CDR:** data arrives through Biza's consent; derived data is deleted with consent (crypto-shredding).
- **Hosting:** Australia only, including LLM inference.
- **Automated decisions:** every plan records its inputs and can be explained (APP 1.7, from 10 Dec 2026).
- **Advice boundary:** no financial product recommendations (no named shares, ETFs, loans or structures such as trusts). Structure changes appear only as checklist items with a referral to an accountant or adviser.
- **Not "financial counselling":** it is an accredited title. Triage refers to the National Debt Helpline when a case needs advocacy.

---

## 17. Out of scope for the pilot

- Custody, wallets that hold money, auto-investing, lock-ups.
- Moving money (PayTo, payment initiation).
- Product recommendations, affiliate links.
- Tax and benefit calculations (the user supplies net figures).
- Emotional-state inference, peer comparison, rewards for activity.
- Personal inflation indices, macro data feeds, MCP server.
- Native apps, Sign in with Apple, Android wallet hints.
- Pricing and subscriptions.

---

## 18. Milestones (E22)

| # | Milestone | Done when |
|---|---|---|
| M0 | Clean-up and docs | V1 docs archived; V1 domain, teaser and `SplurgeGoal` removed; CI green on an empty domain |
| M1 | Data model | Schema migrated; logs append-only; projections rebuild from logs; per-member ledgers; crypto-shredding key per member |
| M2 | Ingestion and money map | Uploads (CSV, XLSX, PDF) and Biza bootstrap as a background job; transfer pairing; categorisation; money map confirmed by a test user |
| M3 | Simulator | Golden scenarios §19 reproduce their expected values; floor and timing checks; steady-state check |
| M4 | Modes and options | Mode state machine with hysteresis; options by sacrifice group; counter-proposals; validator |
| M5 | Event intake | Forms for all 7 types from the playbook; then LLM intake producing proposed facts; narration behind the number guard |
| M6 | Monitoring | Daily sync job; check-ins; tripwires; missed-obligation alerts; attribution; email and web push |
| M7 | Households | Invites, visibility, leaving |
| M8 | Wallet hints | Webhook, Shortcut, matching, expiry |
| M9 | Pilot launch | 5 households onboarded; Biza terms confirmed in writing |

---

## 19. Golden scenarios (acceptance tests)

All four were computed by hand in **fortnightly steps** (balances checked at the end of each fortnight), with **invented test values**. The engine computes daily; the owner re-derives the daily expected values in M3 (Red work) and commits them as fixtures. Where a later decision changes a result, it is flagged.

### G7: Andy and Jensen (redundancy, accident, dental)

**Household on Thu 19 Nov 2026** (both paid that day, fortnightly): Andy $3,000 net; Jensen $2,600 net. Essentials $2,200 (rent 1,300, groceries 450, bills pot 250, transport 200). Non-negotiable: Jensen's remittance $300. Discretionary $900.

| Stock | Balance | Target | Flex | A fortnight |
|---|---|---|---|---|
| Everyday | 2,600 | — | — | — |
| Reserve | 6,000 | Tier 2: 8,800 | — | 300 |
| Japan trip, 10 Apr 2027 | 4,000 | 8,000 | Date-fixed | 400 |
| House deposit | 28,000 | 60,000 | Amount-fixed | 1,300 |
| Laptop | 500 | 2,500 | Flexible | 200 |

Floor $2,200. **No events:** Japan funded on time; laptop 8 Apr 2027; deposit 26 Aug 2027.

**Event 1:** Jensen made redundant, last day Fri 27 Nov; final pay 3 Dec = $2,600 + **$25,000 net payout**. Bound 3 months (6 missed pays, 17 Dec – 25 Feb). Window 6 months.

| Check | Expected |
|---|---|
| Status quo first breach (1 / 3 / 6-month search) | none / none / 22 Apr 2027 |
| Option A (bridge the gap only) | Discretionary 500; Japan and reserve continue; deposit and laptop paused; bridge $4,200; Held $20,800; no breach in any scenario; deposit done 23 Sep 2027 / 4 Nov 2027 / 27 Jan 2028 |
| Option B (replace full pay) | Bridge $15,600; Held $9,400; breach 6 May 2027 if the search runs 6 months |
| Option C (maximum runway) | Discretionary 400; everything paused; Held $25,000; Japan $5,600 on 8 Apr in the 3-month case |
| Counter-proposal: A at discretionary 650 | Gap $850 a fortnight; bridge $5,100; Held $19,900; no breach |

**Event 2 (Fri 15 Jan 2027):** uninsured at-fault car accident; dental quote. State on 14 Jan: Everyday 2,600; Reserve 7,200; Japan 5,600; Deposit 29,300; Laptop 700; Bridge 2,550; Held 19,900.

| Cost | Range | Due |
|---|---|---|
| Car repair | 6,000 – 12,000 | ~5 Feb |
| Other driver's claim | 2,000 – 8,000 | mid-March or later |
| Dental | 3,400 | 28 Jan |

| Check | Expected |
|---|---|
| High total vs available | 23,400 vs 20,350 (Held + $450 bridge leftover); gap 3,050 |
| Status quo | High case: breach 11 Mar 2027. Low case: none |
| Mode | Constrained with warning (breach 4 fortnights away) |
| Recommended | Discretionary 650 → 500; Held pays dental, car, claim; tripwire: laptop $900 then deposit $2,150 if the claim exceeds what's left |

**Actual outcome:** car $9,800 (5 Feb); Jensen offered a job 18 Feb, starts 1 Mar at the same pay; claim $5,900 (20 Mar).

| Check | Expected |
|---|---|
| Held after each cost | 16,500 → 6,700 → (bridge leftover +450) 7,150 → 1,250 |
| Japan | $8,000 on 8 Apr; goal met; frees $400 |
| Reserve | Tier 2 met 8 Apr (frozen tier for the exit test, R17) |
| Back to Normal | 22 Apr 2027 (4 stable paydays, reserve ≥ 60%) |
| Laptop / deposit | 1 Jul 2027 / 4 Nov 2027 |
| Floor | Never breached |

**Flag:** this run predates R14. From 11 Mar to 22 Apr, unallocated money ($1,400) sat in Everyday; under R14 it goes to Held. Held values after 11 Mar must be re-derived.

### G8: V., 31, Sydney (two-step payday, trips, behavioural leaks)

Single. Fortnightly pay: salary $3,241, then $612 packaged pay **the next day**. Paydays from 9 Dec 2026. Rent $1,170 a fortnight (automated); India remittance $604 a fortnight (non-negotiable, includes a rupee loan EMI); Amex cleared each payday (bills, groceries, transport, personal, subscriptions: ~$932 a fortnight in steady state); fun money $550 a fortnight (strict, R18). Reserve envelope $4,993 on 29 Nov 2026. Trips: Mackay 13 Dec – 3 Jan ($1,200), India 5 Jan – 5 Feb ($2,979). Paid leave arrives on normal paydays (no lump sum).

Plan he adopted for the trip window (AUD, each payday = $3,853):

| Payday | 9 Dec | 23 Dec | 6 Jan | 20 Jan | 3 Feb |
|---|---|---|---|---|---|
| Rent | 1,170 | 1,170 | 1,170 | 1,170 | 1,170 |
| India | 604 | 604 | 604 | 604 | 604 |
| Clear the Amex | 550 | 400 | 350 | 350 | 350 |
| Mackay money (fun envelope) | 800 | 400 | – | – | – |
| India trip money | – | 1,279 | 700 | 600 | 400 |
| Reserve (remainder) | 729 | 0 | 1,029 | 1,129 | 1,329 |

| Check | Expected |
|---|---|
| Essentials a fortnight / floor | $1,968 / $1,968 |
| Reserve tiers | 3,937 · 7,874 · 11,811 |
| Reserve after paydays 9 Dec, 23 Dec, 6 Jan, 20 Jan, 3 Feb | 5,722 · 5,722 · 6,751 · 7,880 · 9,209 |
| Tier 2 met | 20 Jan 2027 |
| Mode | Normal throughout |
| Timing check | Anything paid from the $612 is dated the day after salary |
| Steady state from 17 Feb (fun 550) | +$597 a fortnight before travel |
| Steady state at historical fun ($983) | +$164 a fortnight before travel |
| Travel that wipes out saving | above ~$1,293 a month |

### G9: Parental leave (single, $140k)

Paydays fortnightly from 3 Dec 2026. Net pay $4,000. Rent-free (stored as a **$0 housing flow**, D13). Essentials $900, plus baby essentials $200 from the birth; non-negotiable $300; discretionary $1,100 → $600 during leave. Offset/reserve $30,000. Baby due 15 Apr 2027 (± 2 weeks). Set-up costs $3,000 – $5,000 before the birth.

| Phase | Paydays | Net a fortnight | Reserve at end |
|---|---|---|---|
| Working | to 25 Mar 2027 | +1,700 | 40,300 (after $5,000 set-up) |
| Employer leave, full pay (12 weeks) | 8 Apr – 17 Jun 2027 | +2,000 | 52,300 |
| Government Parental Leave Pay ($1,700 net, 26 weeks) | 1 Jul – 16 Dec 2027 | −300 | 48,400 |
| Unpaid | 30 Dec 2027 – 20 Apr 2028 | −2,000 | **30,400 (lowest)** |
| Part-time 3 days ($2,570) + childcare $150–$300 | from 4 May 2028 | +270 | rising |

| Check | Expected |
|---|---|
| Lowest point | $30,400 on 20 Apr 2028 |
| Baby 2 weeks early | lowest $28,700 |
| Extra unpaid leave before the floor | up to 14 more fortnights |
| Steady state | +$270 at discretionary $600; **−$230 at $1,100: structural deficit flagged at declaration** |

### G10: Building while renting (solo parent)

Paydays fortnightly from 3 Dec 2026. Net pay $3,250 + Centrelink $520 (covers groceries). Rent $1,100; groceries 520; bills 250; transport 250; kids' activities $600 (non-negotiable); discretionary $200. Savings $10,000. Construction loan $530k at 7.0%, interest-only on drawn amounts: $330k now, $440k at lock-up (4 Feb 2027), $500k at fixing (8 Apr), $530k at handover; then principal and interest $1,627 a fortnight. Ownership costs $200 a fortnight from handover. Lease notice 21 days.

| Check | Expected |
|---|---|
| Deficit a fortnight | −38 now → −335 after lock-up → −496 after fixing → −977 in the handover overlap |
| Handover 6 May 2027 (on time) | lowest $5,561 on 20 May; floor holds |
| Handover 1 Jul (2 months late) | lowest $3,576 on 15 Jul; holds, below reserve tier 1 |
| Handover 2 Sep (4 months late) | lowest $1,095 on 23 Sep; **floor breached** (post-handover floor $1,220) |
| Options for the late case | discretionary 100 → lowest $3,195; discretionary 0 → $5,295; notice timed to handover, no overlap → $3,050 |
| Mode today | Constrained with a warning and a tripwire (breach ~10 months away) |
| Steady state after handover | +$123 a fortnight |

---

## 20. Open items

| Item | Owner |
|---|---|
| Biza openfeed terms and data format, in writing | Owner, before M9 |
| Background job runner and email provider (new dependencies) | Owner approval at M2 and M6 |
| Web push library | Owner approval at M6 |
| Playbook source pages and as-of dates | Owner, during M5 |

---

## Appendix A: Playbook content

| Type | Anchor | Key intake questions | Effects | Alternative translations | Scenarios | End |
|---|---|---|---|---|---|---|
| **Leave** | Start or due date (range for a birth); phases are offsets | Paid, half-pay or unpaid? Employer weeks? Government pay eligible, and before, with or after employer leave? Partner sharing? Total time off? Return days? Job guaranteed? | Salary versions per phase; government pay as a new flow from a new payer; set-up one-offs; stated discretionary | Full vs half pay; government pay concurrent vs after; return days | Anchor early or late; unpaid stretch extended | First full cycle after return; steady-state check |
| **Income change** | Last day of work | Whose? Final pay date? Payout before or after tax? Leave paid out? Planning bound (1, 3, 6 months)? | Salary → $0, returning at a new rate on collapse; payout one-off split into bridge and Held | Bridge size (gap only, full pay, none); discretionary level | Job found at 1, 3, 6 months; same or lower rate | Scenario collapses on a matching salary; then the exit criteria |
| **One-off big cost** | Incident date; each cost its own due date | Insured? At fault (the other party's claim)? Repair, write-off or replace? Needed to earn income? Anything else going on? | Each cost a dated range; high value planned; payment plan → liability | Excess only; lump sum vs payment plan; repair vs replace | Range ends; claim timing | All costs actual and paid, or handed to New debt |
| **Recurring cost** | First charge date | Amount, frequency, contract length, exit fee? Financed device? Which account? Essential? | New flow version to contract end; device balance as a 0% liability if financed | Outright vs financed; cheaper plan | None | Contract end |
| **New debt** | Drawdown date | Balance, currency, rate (fixed or floating), minimum repayment, term, early-repayment fees? Repayment fixed in which currency? | Negative stock with rate; minimum repayment as an obligation flow; currency range | Pay in full, pay to the tier line, minimum only | Exchange rate; floating rate | Balance zero; repayment flow freed |
| **Housing change** | Settlement or handover (range for builds); lease end = anchor + notice | Buying or renting? Settlement range? Loan, rate, interest-only during build? Draw schedule? Rent and notice period? Grants and their dates? Costs at handover? | Rent until anchor + notice; construction interest steps at each draw; principal and interest from handover; ownership costs; deposit pot consumed (goal met) | Notice now vs at completion; offset vs redraw | Handover on time, 2 or 4 months late; rate changes | First full cycle after the lease ends and repayments start |
| **New dependant** | Arrival date (range); childcare start as its own offset | Due date? Childcare days, start date, cost after subsidy? Set-up costs? Family payments to confirm? Leave bundled? | Dependant essentials; childcare flow; confirmed family payments | Childcare days paired with return days | Childcare cost range; start slips | When all its flows have started |

**Checklist items and sources** for each type are in `docs/playbook/` (M5).
