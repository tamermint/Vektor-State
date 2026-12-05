# Vektor-State

A household cash-flow engine for life events.

Vektor reads 12 months of a household's bank data, builds a map of how their money actually moves, and keeps it current. When something happens, or is about to (a redundancy, a baby, a build running late), the household describes it in plain words. Vektor simulates their money day by day across overlapping events and proposes up to three plans, each giving up something different. The user picks one and makes the bank changes themselves. **Vektor never moves money.**

A deterministic engine computes every number. An LLM only turns words into *proposed* facts and explains the engine's results. It never computes, rounds or invents a number.

> **Status:** V2, milestone M0 (clean-up). The V1 code ("Safe-to-Splurge") is kept at tag `v1-final`; its docs are in `docs/archive/v1/`.

## Documents

| Read | For |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Rules, ownership (Red / Amber / Green), workflow |
| [`docs/PILOT_V2_SPEC.md`](docs/PILOT_V2_SPEC.md) | What the system does; golden scenarios (§19) are the acceptance tests |
| [`docs/PILOT_V2_REPO_MAP.md`](docs/PILOT_V2_REPO_MAP.md) | Where code lives, names, schema, dependencies, milestones |
| [`docs/decisions/`](docs/decisions/) | Accepted decision records (`0001` is the V2 baseline) |
| [`docs/proposals/`](docs/proposals/) | Open trade-off discussions; no authority until accepted |
| [`docs/QUESTIONS.md`](docs/QUESTIONS.md) | Open questions for the owner |
| [`docs/LEARNING_LOG.md`](docs/LEARNING_LOG.md) | Owner's learning notes from protected sessions |

## Stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Prisma 7 + PostgreSQL · Zod · Jest + fast-check · Playwright.

## Getting started

Needs Node.js 20 and pnpm 10.

```bash
pnpm install          # also runs prisma generate
pnpm dev              # http://localhost:3000
```

Environment variables go in `.env.local`, which is never committed. Until M1 lands, the app needs `DATABASE_URL`, `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.

## Checks (CI runs all four)

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm test
pnpm build
```
