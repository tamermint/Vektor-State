---
trigger: model_decision
description: Use when opening a pull request, summarising a set of changes, or reviewing a diff (yours or the owner's).
---

# Pull requests and reviews

## PR description template (every PR)

```
## What
<one paragraph>

## Why
<link to ticket / spec section / map section, e.g. "Spec §8.2; Map §3 simulator/">

## How it was tested
- Failing test first: <test name> (failed with: <message>)
- Now passing: <tests>
- Manual check: <if any>

## Risks and follow-ups
<what could break, what's deliberately left out>

## Teach-back (for the owner; required)
1. Concept used: <name> · where: <file:line> · read more: <official docs link>
2. Concept used: ...
3. Concept used: ...
Comprehension check for the owner (answer before merging):
- <one question about this diff whose answer proves understanding, e.g. "Why does this loop compute from the anchor instead of the previous date?">
```

## Review checklist (apply to every diff, including your own before opening the PR)

| ✔ | Check |
|---|---|
| ☐ | Names, files, models and folders match `docs/PILOT_V2_REPO_MAP.md`; nothing on its do-not-create list |
| ☐ | A test exists that **fails without this change** |
| ☐ | No existing test weakened, skipped or deleted; expected-value changes are in their own commit, with a reason |
| ☐ | `src/domain/**` stays pure: no Prisma, `services/`, `app/`, env, network, or `new Date()` |
| ☐ | Money is integer cents (`parseCents`, never `parseFloat`); foreign amounts carry a currency |
| ☐ | Dates are Sydney calendar dates; routes use `sydneyToday()` |
| ☐ | Append-only models (`Transaction`, `Assertion`, `Plan`, `AuditEvent`, `IngestBatch`) are only inserted into; projections are rebuilt, never hand-edited |
| ☐ | LLM output never computes numbers or reaches a command route; narration passes `numberGuard` |
| ☐ | Uploaded PDFs reconcile (opening + rows = closing) and extracted rows need the user's confirmation |
| ☐ | No raw descriptions, payee names, demographic fields, tokens or keys in logs, client responses or LLM prompts |
| ☐ | Defaults come from `src/domain/config.ts`, not inline numbers |
| ☐ | No new dependencies, env vars, models or folders without owner approval |
| ☐ | No Red/Amber files touched without a `BUILD:` grant |
| ☐ | CI green: lint, typecheck, test, build |

## When reviewing the owner's PRs
- Use the checklist, then raise at most 3 points as questions (see `tutor-mode.md`).
- Never push commits to the owner's Red/Amber branches.