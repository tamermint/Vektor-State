# 0001 · V2 design baseline

| | |
|---|---|
| **Status** | Accepted |
| **Date** | 5 Dec 2026 |
| **Decided by** | Vivek |
| **Supersedes** | — |
| **Source** | The owner's "Vektor V2 — Design Decision Log" (Claude Doc), exported at revision 516. That doc is now a read-only record; this file is the source of truth |

## Context

V1 was designed solution-first. V2 was designed from the problem: households getting through life events without a cash crunch, on top of a calibrated bucket system. The decisions below came out of that design work, tested against four hand-computed scenarios (G7–G10 in the spec).

## How to read this record

- Each decision keeps its original ID (D, R, E, T). Later decision records refer to these IDs.
- To change one, write a new decision record that names the IDs it supersedes. Never edit this file except to mark a superseded ID.
- D1 lists five primitives; D17 later made a liability a negative stock, so in practice there are four.

## Decisions

### Domain model

The engine speaks a small, closed vocabulary; life events are translated into it. The event catalogue can grow without touching engine code.

| # | Decision | Why |
|---|---|---|
| D1 | Five primitives: **flow, one-off, stock, liability, constraint** | New event types need no engine change |
| D2 | A flow keeps one identity with **versions over time**; each version has exactly one cause | Leave phases, part-time returns and pay rises stay explainable |
| D3 | Amounts and dates can be **ranges**, on one-offs and flows alike; the plan uses the high value | Childcare, repair quotes and indexed payments are uncertain |
| D4 | Phase dates are **offsets from an anchor date** that carries its own range | An early or late birth re-derives every phase at once |
| D5 | Events are **named bundles of effects**; the playbook is keyed by cause and written in effects | The cause holds the knowledge (at fault means a liability) |
| D6 | Each playbook entry holds: questions to ask, default effects, alternative translations, goals to suggest, checklist items | Alternative translations become options |
| D7 | Effects keep a reference to their cause and are **never edited by hand**, only re-derived | Correction, decay and explanation stay consistent |
| D8 | Seven event types: income change, leave, new dependant, housing change, one-off big cost, new debt, recurring cost. Household change is a **router** to them, scoped to a member | Keeps the type list small |
| D9 | A liability always arrives with its **minimum repayment flow**, classified as an obligation | The balance alone never touches cash flow |
| D10 | **Held** is a separate envelope: caused by an event, temporary, with a release condition. Never commingled with the reserve | Keeps the float earmarked for its uncertainty |
| D11 | Logical **envelopes over physical accounts**, reconciled at each check-in | One savings account can hold reserve, Held and goal pots |
| D12 | Household = **per-member ledgers plus a shared view**; consent per member; either member decides on their own money, both on shared stocks | Consent, separation and financial-abuse safety |
| D13 | Things that are free for now (rent-free housing) are stored as **$0 flows** | A later change becomes a new version with a cause |
| D14 | **Composition, not inheritance**; an item's role is a reassignable attribute | Items change kind over time |
| D15 | The user supplies **net** figures, prompted at each phase boundary | Vektor is not a tax or benefits calculator |
| D16 | A planned, chosen event (sabbatical, parental leave) also creates a date-fixed funding goal ahead of it: the money needed during the gap, minus any income during it | Turns a future gap into a savings target today |
| D17 | A liability is a stock with a negative balance and a rate, linked to its minimum repayment flow (D9). In practice four primitives | Interest, minimum vs extra repayments and offset links all need the rate |
| D18 | Separation: no default split. Shared stocks are tagged and identified separately, with a pointer to legal and family-relationship advice | Splitting money is family-law territory and often high-conflict |
| D19 | The playbook is owned by the system owner for now; every inference cites its source | No counsellor in the design yet; claims stay checkable |
| D20 | Obligations carry a currency. A foreign-currency obligation (a rupee EMI) is a flow whose AUD amount is a range driven by the exchange rate | Remittances and overseas debts are first-class for migrant households |
| D21 | Household invites: a member invites another, who signs up and consents separately. Only shared envelopes and goals are visible by default; personal accounts stay private unless shared; anyone can leave or revoke sharing at any time | Per-member consent and financial-abuse safety |

### Rules: constraints, goals and orders

The engine reads items, rules and intentions; causes exist only for explanation. Constraints are never changed by the compiler, only by the user.

| # | Decision | Why |
|---|---|---|
| R1 | Four kinds of thing: **causes** (events, scenarios), **items** (flows, one-offs, stocks, liabilities), **rules**, **intentions** (goals) | Engine input = items + rules + intentions |
| R2 | **System invariants:** floor never breached, essentials always covered, no "spend nothing" plan, no credit float. The compiler reads them and never writes them; a separate validator checks every plan | Defence in depth |
| R3 | Floor = **2 weeks of essentials** (default) | Small and achievable on day one |
| R4 | Reserve target in **tiers of 4, 8 and 12 weeks** of essentials; meeting a tier closes the goal and re-opens it at the next | A fixed $5k floor would put low-savings users in crisis at signup |
| R5 | **User non-negotiables** (a remittance, kids' activities) are never changed by the compiler; they can be time-scoped; when infeasible, the user chooses which to relax | Values belong to the user |
| R6 | Everything is either a **goal** or an **obligation**. Obligations are fixed in amount and date: commitments, bills, minimum repayments | Obligations never enter goal trade-offs |
| R7 | Goal flex types: **amount-fixed** (house deposit), **date-fixed** (wedding, fixed-date holiday), **flexible** (car, phone, laptop). A default per category, one tap to confirm | Decides which lever bends when capacity drops |
| R8 | **Funding order:** date-fixed → amount-fixed → flexible, with priority rising as a deadline nears, and a feasibility check before any new goal is accepted | Avoids starving lower goals |
| R9 | **Drawdown order**, suggested and rejectable (decline moves to the next step): cut discretionary (amount stated by the user, history shown beside it) alongside stocks: flexible pots → amount-fixed → date-fixed → reserve → user non-negotiables (user decides). Essentials are never on the list | Raid first what hurts least to lose |
| R10 | A reserve draw below **60% of target** needs explicit confirmation in Constrained; in Triage the reserve is the tool | The reserve is for crises, not casual use |
| R11 | **Other assets** (shares) are mentioned only once goal pots and reserve are exhausted: no computed amount, no choice of what to sell, a CGT caution and a referral to a tax accountant | Advice and tax boundary |
| R12 | **Windfalls:** none expected; the allocation question is asked the first time one arises. For variable earners, income above their floor is a windfall | Prevents lifestyle creep |
| R13 | Money left in an expired goal becomes **unallocated** at the next run, never an inflow | Avoids double-counting income |
| R14 | Default home for unallocated money: Normal → windfall rule or goal priority; Constrained → **Held**; Triage → restoring the floor and non-negotiables | No dollar left floating |
| R15 | **Possible inflows** (family payments, concessions) are excluded until the user confirms them, and prompted at event intake | Conservative by default |
| R16 | "Essentials" for floor and reserve weeks means essentials only; non-negotiables are checked separately | Keeps the floor small; non-negotiables stay protected by their own step |
| R17 | The 60% exit test uses the current reserve tier's target; the tier is frozen on entering Constrained or Triage (confirmed 5 Dec 2026) | Reaching a tier mid-recovery should not raise the exit bar |
| R18 | The fun envelope is strict: when it is empty, the user waits for the next payday; it never borrows ahead | Stops savings acting as an overdraft |
| R19 | A trigger the user states (such as loneliness) only sizes the budget; nudges never mention it unless the user asks | Budget the need, never judge it |
| R20 | Default funding order for surplus: reserve tier 1 → extra repayments on debt at 10% or more → reserve tier 2 → goals (date-fixed first, R8). Minimum contributions to date-fixed goals continue throughout. The user can reorder; the engine shows what each order costs | Tier 1 stops the next shock landing on credit; high-interest debt costs more than savings earn |

### Engine and the reasoning loop

A fixed workflow runs every event through the same eight stages; the LLM works inside stages, never choosing the next one. The objective is **minimum deviation from the adopted plan**, subject to invariants and non-negotiables.

1. **Intake:** what happened, to whom, when. The LLM asks the playbook's questions and parses answers into a proposed fact.
2. **Quantify:** the user supplies amounts, ranges, scenario bounds and dates. Vektor never estimates a cost itself.
3. **Simulate:** every candidate option against every scenario; the forecast window always extends past the scenario bound.
4. **Classify:** the engine sets the mode from the time to breach.
5. **Propose:** three meaningfully different options, ranked by the objective; the LLM narrates, numbers pass the number guard.
6. **Decide:** the user, or both members for shared stocks. A user counter-proposal is evaluated like any option.
7. **Commit:** append the fact, update current facts, append the plan adoption, output bank actions.
8. **Monitor:** open items, tripwires, scenario-bound check-ins, mode exit criteria.

| # | Decision | Why |
|---|---|---|
| E1 | **Two confirmations:** "is this event true?" then "do you adopt this plan?" | A user can confirm the baby without accepting the new savings rate |
| E2 | Checking existing facts has three outcomes: **new, correction, match** (declared leave matches the later income drop) | No double counting; free forecast-accuracy data |
| E3 | Re-plan triggers: event declared or edited, phase boundary near, scenario collapses, milestone met, detected flow change (confirmed), forecast error past threshold. Changes below max($25, 10%) are ignored | Re-plan before the money moves, not at the crunch |
| E4 | **Scenarios** are uncertainty (job in 1, 3 or 6 months); **options** are choices. Simulate the full matrix, show 3 options | Simulation is cheap; attention is not |
| E5 | Candidates = **alternative translations × lever settings**, enumerated. The LLM may add out-of-vocabulary levers (payment plans, hardship arrangements) as schema-checked strategies, translated into primitives and evaluated by the engine | Generate with the model, verify with the engine |
| E6 | Modes are **stored state** with entry time, reason and exit conditions (hysteresis) | The same balances can sit in different modes |
| E7 | **Triage** when time to breach is shorter than the lead time of the slowest lever needed (default 2 fortnights) | Warnings must arrive before mitigation is too late |
| E8 | **Exit to Normal:** income restored, 4 stable pay cycles, reserve at 60% or more of target | Stops goals flipping on and off |
| E9 | Worst case is **bounded**: the user picks 1, 3 or 6 months (default 6); a check-in comes before the bound expires | Unbounded worst cases produce "spend nothing" |
| E10 | **No reply:** push, then email, then an in-app banner; re-forecast on what is observed, never on the last assumption; never adopt a plan unconfirmed | The user is the only actuator |
| E11 | **Steady-state check** after every event: the first full cycle once all phases end. Negative means a structural deficit, flagged now, with the levers that close it | Shows the life after the event at decision time |
| E12 | **Hardship view:** what is covered until when, the gap, what can be deferred, and where to get help (National Debt Helpline 1800 007 007, Services Australia) | Change the framing, never the truth |
| E13 | The LLM never computes or estimates a number, decides a mode, or reaches a command route | Testable, explainable, safe |
| E14 | Options differ by what the user gives up: group candidates by sacrifice (spending, a goal's date, a goal's amount, the reserve), take the best in each group, show the top 3 | Numbers always differ; sacrifices are what people choose between |
| E15 | A plan that breaches the floor months away may be adopted: caution first (breach date shown, acknowledgement recorded), with a tripwire ready to re-open it | Autonomy, with a safety net |
| E16 | Each lever carries a lead time (pause a transfer: a day; hardship arrangement: weeks; selling shares: days plus tax), feeding the triage threshold in E7 | Makes E7 computable |
| E17 | The router runs at the user level and outputs per-account transfers. Two checks: (1) the sum of unearmarked liquid envelopes stays at or above the floor, which decides the mode; (2) every account with an outgoing payment can cover it on that day, a timing check that never changes the mode. Fun money, trip money, earmarked rent and Held do not count towards the floor | A router account designed to end at $0 must not trigger Triage, but a payment from an empty account still bounces |
| E18 | Forecast-error attribution: every miss is labelled behavioural (the plan was right, the person did something different), exogenous (something the plan didn't know about) or miscalibration (the plan's own numbers were wrong). The engine proposes the label from evidence; the user confirms; wording stays neutral | Each label needs the opposite fix: support the plan, re-plan for the event, or correct the estimate |
| E19 | Missed-obligation alert: a declared obligation with no matching outflow by the day after payday is flagged that day | The family should not notice before the user does |
| E20 | Notifications in the pilot: email plus web push from an installable web app. Native app push comes later | The pilot is a web app |
| E21 | The engine computes balances day by day but runs only on triggers: an event, a payday check-in, new feed data, a tripwire date | Daily resolution catches a debit before pay; running on triggers keeps it cheap |
| E22 | One V2 pilot, built in milestones: clean-up and docs → data model → ingestion and money map → simulator (golden scenarios pass) → modes and options → event intake (forms, then LLM) → check-ins, sync, alerts, notifications → household invites → wallet hints → launch | Engine and intelligence are one system |

*(Diagram in the original Claude Doc: mode transitions · 3 modes, 5 triggers)*

Tightening is immediate once the engine forecasts a breach inside the lead time; loosening waits for 4 stable pay cycles and a reserve at 60% of target (E7, E8).

### Data and time

The logs are the source of truth; current state is a query over them, never a value that gets overwritten.

| # | Decision | Why |
|---|---|---|
| T1 | **Two append-only logs:** transactions (what the money did) and assertions (facts, confirmations, plan adoptions). The fact table is the current view of the assertion log | Facts never mix into the transaction ledger |
| T2 | **Both times on every assertion:** valid time (when it is true) and recorded time (when we learned it). Corrections and changes are separate kinds of append | Answers "what did we believe when we gave that advice?" |
| T3 | Every plan records the **fact versions it was computed from** | Exact replay, forecast error, APP 1.7 explanations |
| T4 | **Bootstrap** from the first read (uploads or an aggregator): money map validated by the user, past regime breaks detected, baseline taken from after the last break, coverage recorded. Then ask about upcoming events and goals | Twelve months of history can mix two lives |
| T5 | **Deletion by crypto-shredding** (a key per user, destroyed on deletion) is the proposed answer for append-only logs vs CDR and privacy deletion | Must be decided before the first row is written |
| T6 | **Storage direction:** server-side, per-user envelope encryption, Australian region. Fully on-device is ruled out | Push, CDR delivery, households and LLM calls all need a server |
| T7 | T5 and T6 confirmed: hosting in Australia only. LLM inference also runs in Australia (decided 29 Nov 2026) | APP 8 cross-border disclosure and CDR offshore rules |
| T8 | Bank data: Biza openfeed is the primary connected source; statement uploads are a first-class choice at sign-up, not only a fallback; Redbark is for the owner's own development only. Confirm Biza's terms in writing before real households connect | Low cost per household, CDR consent handled by Biza |
| T9 | Bootstrap reads 12 months of history as a background job with progress shown; after bootstrap the engine works from flows and projections, never raw history. Timed against a synthetic 12-month dataset per golden scenario | Annual bills only show up in 12 months of history |
| T10 | Wallet hints: an Apple Pay tap sends merchant and amount to a private Vektor webhook through a ready-made Shortcuts automation. Hints are matched to the bank transaction when it arrives and expire otherwise; never the source of truth. iPhone only. Last pilot milestone | Live envelope balances minutes after a tap; the trigger is unreliable on its own |
| T11 | Login with Better Auth: sign up with Google, Microsoft or an emailed code, then create a passkey; passkeys for every later sign-in; emailed codes for recovery. Sign in with Apple comes with the native app | Passkey support is stable there; email covers users without Google or Microsoft |
| T12 | No demographic field (name, gender, age, location) enters the engine or the LLM. Raw transaction descriptions never go to the LLM; payee names are stripped or tokenised first. Internal records use pseudonymous IDs | Removes bias; transaction data is still personal information, so privacy obligations apply in full |

### Boundaries: what Vektor does not do

These are out, either for regulatory reasons or because the evidence did not support them.

- **No custody, auto-investing or lock-up wallet.** "Contact support to withdraw" matches investment-scam warning signs, risks unfair-contract-terms action, and contradicts the thesis: the target users need access to their money.
- **No product recommendations:** no specific shares, ETFs, loans or structures such as a trust for a child. Structure changes appear only as checklist items, with a referral to an accountant or adviser.
- **No tax or benefit calculations.** The user supplies net figures; eligibility is checked with Services Australia or the ATO.
- **No LLM-estimated costs, numbers or modes.** Ranges come from the user or a quote.
- **No emotional-state inference** from transactions, and **no peer comparison.** Progress is shown only against the user's own plan and past.
- **Rewards for outcomes only** (crunch-free fortnights, runway gained, milestones met), never for activity or deposits.
- **Not "financial counselling".** It is an accredited professional title. Triage refers to the National Debt Helpline when a case needs advocacy.
- **Pricing on inflows is parked.** Pay-tier pricing needs its own decision later.

### Validation scenarios

Four hand-checked runs back the decisions above. All figures are invented test values, not real user data.

| Scenario | What it tested | Result |
|---|---|---|
| **G7: Andy and Jensen** (dual income; Jensen made redundant with a $25,000 net payout; uninsured at-fault accident; dental bill) | Options A, B and C × a 1, 3 or 6-month job search; Held vs reserve; tripwires; exit hysteresis | Floor never breached; Japan trip funded on time; deposit done 4 Nov 2027 instead of 26 Aug 2027. Keeping the payout liquid covered $19,100 of actual costs without touching goal pots |
| **Flowchart comparison** (same household run through a public spending-priority flowchart) | Whether a better priority order is the value | Both approaches held exactly $51,200 on 20 Mar 2027. The flowchart's reserve fell to $1,967 at its weakest; the value is timing and exposure, not the order |
| **Parental leave** (single, $140k, rent-free, baby due April 2027) | The five primitives, flow versions, anchored phases, the steady-state check | Leave fully funded: low point $30,400 on 20 Apr 2028. The steady-state check found a structural deficit: +$270 a fortnight at $600 discretionary, −$230 at $1,100 |
| V., 31, Sydney (single, fortnightly pay plus salary packaging, India remittance and a rupee loan, two trips over Christmas) | Normal-mode machinery: two-step paydays, trip funding goals, behavioural leaks, a new phone contract, the steady-state check | Dec–Feb plan holds: buffer $4,993 to $9,209 on 3 Feb, tier 2 reached 20 Jan, India paid every payday. Steady state from 17 Feb: +$597 a fortnight before travel; travel above ~$1,290 a month, or fun money drifting back to its $983 average, wipes out saving |

G7 becomes the engine's golden scenario once the open questions on the 60% test and floor-breaching plans are settled.
