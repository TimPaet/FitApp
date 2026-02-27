# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-26)

**Core value:** One place to track workouts, food, and weight — with an AI coach that turns
the combined data into personalised, actionable guidance toward each user's goal.
**Current focus:** Phase 1 — Foundation

## Current Position

Phase: 1 of 8 (Foundation)
Plan: 1 of 5 in current phase
Status: In progress
Last activity: 2026-02-27 — Plan 01-01 complete (scaffold + tRPC/Drizzle/Better Auth wiring)

Progress: [█░░░░░░░░░] 2%

## Performance Metrics

**Velocity:**
- Total plans completed: 1
- Average duration: 9 min
- Total execution time: 0.15 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation | 1 | 9 min | 9 min |

**Recent Trend:** 01-01 completed in 9 min (2 tasks, 26 files)

*Updated after each plan completion*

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

### Pending Todos

None yet.

### Blockers/Concerns

- [Phase 1]: Verify Better Auth current stability before committing — launched 2024, rapidly maturing but newer than NextAuth. See SUMMARY.md gap notes.
- [Phase 5]: Confirm Open Food Facts API current endpoint format before implementation — API has evolved over time.
- [Phase 7]: Verify current Claude 3.5 Sonnet pricing and Vercel AI SDK streaming patterns before Phase 7 scope is finalised — AI APIs change frequently.
- [Phase 8]: Confirm Claude vision API accuracy benchmarks and per-call pricing before Phase 8 scope is finalised — cost model must be validated.

## Session Continuity

Last session: 2026-02-27
Stopped at: Completed 01-foundation/01-01-PLAN.md (scaffold + wiring complete)
Resume file: None
