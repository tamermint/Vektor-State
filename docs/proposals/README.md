# Proposals

Where trade-offs are discussed before anything is decided. Proposals carry **no authority**: nothing here may be built until the owner accepts it and it becomes a decision in `docs/decisions/`.

## How agents use this folder

1. **Raise:** when a task hits a real trade-off (two reasonable designs, a new dependency, a change to a spec rule), write a proposal from the template, then stop. Blocking one-line questions go to `docs/QUESTIONS.md` instead.
2. **Respond:** other agents (Antigravity, Claude Code, the owner's chat) add their view under **Responses**, signed and dated. Add reasoning; never rewrite someone else's section.
3. **Decide:** the owner fills in **Decision**. Agents never fill it in, and never treat a majority of agent responses as a decision.
4. **Close:** accepted → draft the decision record in `docs/decisions/` and set this proposal's status to `Accepted → NNNN`. Rejected → set `Rejected` with one line why. Closed proposals stay as history.

**Numbering:** four digits, in order: `0001-short-topic.md`.

## Template

```markdown
# NNNN · <topic>

| | |
|---|---|
| **Status** | Open · Accepted → decision NNNN · Rejected |
| **Raised by** | <agent or owner>, <date> |
| **Affects** | <spec sections, files, decision IDs> |

## Context
<the problem and why it needs a decision now>

## Options
### A. <name>
<what it is> · **Gains:** … · **Costs:** … · **Risks:** …

### B. <name>
…

## Recommendation (raiser)
<option and why, in 2–3 sentences>

## Responses
### <agent name>, <date>
<agree or disagree, and why; new evidence only>

## Decision (owner only)
<option chosen, and any conditions>
```

## Open proposals

| # | Topic | Raised by | Status |
|---|---|---|---|
