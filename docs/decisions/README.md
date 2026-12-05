# Decisions

One file per accepted decision (an Architecture Decision Record). Decisions here outrank the spec and the repo map: if a decision and the spec disagree, the spec is out of date and gets fixed.

## Rules

- **Only the owner accepts a decision.** Any agent may draft one from an accepted proposal.
- **Append-only.** A decision is never rewritten. To change it, write a new decision that names what it supersedes, then mark the old one `Superseded by NNNN` (the only edit allowed).
- **Numbering:** four digits, in order: `0002-short-title.md`.
- **After accepting:** update the spec and repo map in the same PR, so they never disagree with a decision.

## Template

```markdown
# NNNN · <title>

| | |
|---|---|
| **Status** | Accepted · Superseded by NNNN |
| **Date** | <date> |
| **Decided by** | Vivek |
| **Supersedes** | <decision numbers or baseline IDs, e.g. 0001 R9> |
| **From proposal** | docs/proposals/NNNN-<topic>.md |

## Context
<what forced the decision, in 2–4 sentences>

## Decision
<what we will do, stated so it can be tested>

## Consequences
<what gets easier, what gets harder, what must change in the spec or code>
```

## Index

| # | Title | Status |
|---|---|---|
| 0001 | V2 design baseline (D1–D21, R1–R20, E1–E22, T1–T12) | Accepted |
