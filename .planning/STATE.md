---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
status: unknown
last_updated: "2026-02-27T09:12:09.482Z"
progress:
  total_phases: 1
  completed_phases: 0
  total_plans: 5
  completed_plans: 3
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-26)

**Core value:** One place to track workouts, food, and weight — with an AI coach that turns
the combined data into personalised, actionable guidance toward each user's goal.
**Current focus:** Phase 1 — Foundation

## Current Position

Phase: 1 of 8 (Foundation)
Plan: 5 of 5 in current phase
Status: In progress — paused at checkpoint:human-action (Vercel/Neon setup required)
Last activity: 2026-02-27 — Plan 01-05 Task 1 complete (vercel.json, GitHub Actions workflow, .gitignore created)

Progress: [█░░░░░░░░░] 2%

## Performance Metrics

**Velocity:**
- Total plans completed: 1 (01-05 paused at checkpoint — 1 task done, 2 pending human action)
- Average duration: 9 min
- Total execution time: 0.15 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation | 1 | 9 min | 9 min |

**Recent Trend:** 01-01 completed in 9 min (2 tasks, 26 files); 01-05 Task 1 in 2 min (3 files created)

*Updated after each plan completion*
| Phase 01-foundation P02 | 5 | 2 tasks | 9 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Key decisions recorded during research and roadmap:

- [Pre-build]: Stack — Next.js 15 App Router + TypeScript + Tailwind + Drizzle ORM + Neon (Postgres) + Better Auth + Vercel AI SDK + Claude 3.5 Sonnet + Cloudflare R2 + Recharts + Vercel Pro
- [Pre-build]: Auth approach — Better Auth (self-hosted sessions in own DB, no MAU limits, GDPR-friendly); fallback to Clerk if Better Auth proves unstable at implementation time
- [Pre-build]: Food DB approach — USDA SR Legacy subset imported locally (~8K foods) as primary; USDA FDC API for extended branded search; Open Food Facts for barcode lookup only
- [Pre-build]: Mutations pattern — Server Actions for simple single-step mutations (log weight, mark set complete); tRPC for queries and multi-step mutations (workout session flow)
- [Pre-build]: AI context budget — `assembleCoachingContext(userId)` capped at ~4,000 tokens from aggregated DB summaries; raw log rows never sent to LLM
- [Pre-build]: Macro storage — NUMERIC(8,3) for all macro values; NUMERIC(7,2) for quantity_g; no INTEGER or REAL types for food data
- [01-01]: tRPC v11 uses createTRPCOptionsProxy (server) + createTRPCContext (client) — no createHydrationHelpers or createTRPCReact in v11
- [01-01]: Next.js 16 renames middleware to proxy — src/proxy.ts exports `proxy` function (not `middleware`)
- [01-01]: Package named fittrack-ai (npm lowercase restriction prevents using directory name "Test")
- [01-01]: Tailwind CSS 4 installed (CSS-first @import syntax, no tailwind.config.js)
- [01-05]: Vercel region iad1 — matches Neon US East default to minimise serverless-to-DB latency
- [01-05]: NEON_PROJECT_ID stored as GitHub Actions variable (not secret) — not sensitive data per Neon docs
- [01-05]: DATABASE_URL not set manually in Vercel — auto-injected by Neon Vercel Integration per deployment
- [01-05]: cancel-in-progress: true on PR migration concurrency group — prevents stale migrations on force pushes
- [Phase 01-02]: Better Auth CLI cannot run without live DATABASE_URL — auth tables written manually as pgTable to match Better Auth 1.4 model schema (user/session/account/verification)
- [Phase 01-02]: Better Auth drizzle adapter uses singular table names — exported schema variables must be user/session/account/verification (not users/sessions)
- [Phase 01-02]: pg_trgm GIN index appended directly to generated migration SQL (not in schema TS) to avoid drizzle-kit generating a diff on next run

### Pending Todos

None yet.

### Blockers/Concerns

- [Phase 1]: Verify Better Auth current stability before committing — launched 2024, rapidly maturing but newer than NextAuth. See SUMMARY.md gap notes.
- [Phase 5]: Confirm Open Food Facts API current endpoint format before implementation — API has evolved over time.
- [Phase 7]: Verify current Claude 3.5 Sonnet pricing and Vercel AI SDK streaming patterns before Phase 7 scope is finalised — AI APIs change frequently.
- [Phase 8]: Confirm Claude vision API accuracy benchmarks and per-call pricing before Phase 8 scope is finalised — cost model must be validated.

## Session Continuity

Last session: 2026-02-27
Stopped at: 01-foundation/01-05-PLAN.md — checkpoint:human-action (connect Vercel project, install Neon integration, add GitHub secrets)
Resume file: None
