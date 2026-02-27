---
phase: 01-foundation
plan: 02
subsystem: database
tags: [drizzle-orm, drizzle-kit, neon, postgres, rls, row-level-security, better-auth, pg-trgm]

# Dependency graph
requires:
  - phase: 01-01
    provides: Drizzle db instance (src/server/db/index.ts), drizzle.config.ts, Better Auth instance (src/server/auth.ts)
provides:
  - Complete Drizzle ORM schema for all 8 phases (6 domain files + barrel export)
  - Better Auth tables (user, session, account, verification) as pgTable definitions
  - user_profiles table with onboarding fields, macro targets, and RLS
  - exercises, workout_sessions, workout_templates, workout_exercises, template_exercises, workout_sets, cardio_sessions with RLS
  - food_items (NUMERIC macros per-100g), meals, meal_entries (denormalized macros at log time) with RLS
  - body_weight_entries, body_measurements, personal_records with RLS
  - ai_insights, ai_conversations, ai_messages, ai_weekly_summaries with RLS
  - Drizzle migration SQL (0000_lyrical_joshua_kane.sql) with pg_trgm extension and GIN index
  - All user-data tables protected by RLS pgPolicy using set_config('app.current_user_id')
affects:
  - 01-03 (auth middleware — reads user table for session validation)
  - 01-04 (user profile router — queries user_profiles)
  - 02 (workout logging — inserts into workout_sessions, workout_sets, etc.)
  - 03 (nutrition logging — inserts into meals, meal_entries, food_items)
  - 04 (progress tracking — inserts into body_weight_entries, personal_records)
  - 05 (food search — uses idx_food_items_name_trgm GIN index)
  - 07 (AI coaching — reads ai_insights, ai_conversations, ai_messages)
  - All subsequent phases (all tables are defined here, no schema changes expected)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Better Auth tables written as manual pgTable definitions (user/session/account/verification) — CLI cannot run without live DATABASE_URL"
    - "Better Auth drizzle adapter looks up schema by model name (user, session, account, verification) — exported variable names must match"
    - "All macro/food/weight columns use NUMERIC precision types — never INTEGER or REAL"
    - "Every user-data table has RLS via pgPolicy using current_setting('app.current_user_id')::uuid"
    - "Shared-visibility tables (exercises, food_items) use IS NULL OR user_id policy to allow global + private"
    - "Macros in meal_entries are denormalized at log time — never recalculated from food_items"
    - "personal_records cross-references workout_sets from workout.ts via direct import (no lazy ref needed)"
    - "pg_trgm GIN index appended directly to generated migration SQL (not in schema TS)"

key-files:
  created:
    - src/server/db/schema/auth.ts (user, session, account, verification — Better Auth tables as pgTable)
    - src/server/db/schema/profile.ts (user_profiles with onboarding + macro targets + RLS)
    - src/server/db/schema/workout.ts (7 tables: exercises, workout_sessions, workout_templates, workout_exercises, template_exercises, workout_sets, cardio_sessions)
    - src/server/db/schema/nutrition.ts (food_items with NUMERIC macros, meals, meal_entries with denormalized macros)
    - src/server/db/schema/tracking.ts (body_weight_entries, body_measurements, personal_records)
    - src/server/db/schema/ai.ts (ai_insights, ai_conversations, ai_messages, ai_weekly_summaries)
    - drizzle/migrations/0000_lyrical_joshua_kane.sql (complete migration with pg_trgm extension)
    - drizzle/migrations/meta/ (drizzle-kit metadata)
  modified:
    - src/server/db/schema/index.ts (updated from empty stub to barrel re-export of all 6 domain files)

key-decisions:
  - "Better Auth CLI cannot run without live DATABASE_URL — auth tables written manually as pgTable to match Better Auth 1.4 model schema (user/session/account/verification)"
  - "Better Auth drizzle adapter looks up schema[modelName] — exported variable names must be user/session/account/verification (not users/sessions/accounts/verifications)"
  - "pg_trgm GIN index appended directly to generated migration SQL file rather than as a separate migration — avoids drizzle-kit generating a diff on next run"
  - "personalRecords references workoutSets via top-level import from workout.ts (not lazy ref) — Drizzle handles circular references correctly when both are in schema"

patterns-established:
  - "Schema pattern: user_id columns always reference user.id (not users.id) — Better Auth uses singular table name"
  - "RLS pattern: pgPolicy with current_setting('app.current_user_id')::uuid in every user-data table"
  - "Macro storage pattern: NUMERIC(5,2) for g values, NUMERIC(6,1) for calories, NUMERIC(7,2) for quantity_g"
  - "Denormalization pattern: food macros copied into meal_entries at log time — historical logs never change when food data changes"

requirements-completed: [REQ-AUTH-007, REQ-NFR-002, REQ-NFR-003, REQ-NFR-008]

# Metrics
duration: 5min
completed: 2026-02-27
---

# Phase 1 Plan 02: Database Schema Summary

**22-table Drizzle ORM schema with RLS pgPolicy on every user-data table, NUMERIC macro columns, pg_trgm GIN index, and migration SQL generated for Neon — ready to apply once DATABASE_URL is configured**

## Performance

- **Duration:** 5 min
- **Started:** 2026-02-27T09:05:10Z
- **Completed:** 2026-02-27T09:10:27Z
- **Tasks:** 2 of 2 (schema written + migration generated; migrate apply blocked on DATABASE_URL)
- **Files modified:** 9

## Accomplishments

- Six Drizzle schema domain files covering 22 tables across all 8 planned phases — zero TypeScript errors
- Every user-data table has row-level security via pgPolicy with `current_setting('app.current_user_id')::uuid`
- Complete migration SQL generated with ENABLE ROW LEVEL SECURITY, all CREATE POLICY statements, NUMERIC types, and pg_trgm GIN index appended

## Task Commits

Each task was committed atomically:

1. **Task 1: Write the complete Drizzle schema (all 6 domain files)** - `d325faf` (feat)
2. **Task 2: Generate and apply Drizzle migration to Neon** - `4cbdf98` (feat)

## Files Created/Modified

- `src/server/db/schema/auth.ts` - user, session, account, verification tables (Better Auth managed, manual pgTable)
- `src/server/db/schema/profile.ts` - user_profiles with onboarding fields, RLS
- `src/server/db/schema/workout.ts` - 7 tables: exercises (global+private), workout_sessions, workout_templates, workout_exercises, template_exercises, workout_sets, cardio_sessions
- `src/server/db/schema/nutrition.ts` - food_items (NUMERIC macros per-100g), meals, meal_entries (denormalized macros at log time)
- `src/server/db/schema/tracking.ts` - body_weight_entries, body_measurements, personal_records (with workoutSets FK)
- `src/server/db/schema/ai.ts` - ai_insights, ai_conversations, ai_messages, ai_weekly_summaries
- `src/server/db/schema/index.ts` - barrel re-export of all 6 domain files
- `drizzle/migrations/0000_lyrical_joshua_kane.sql` - complete migration SQL (22 tables + pg_trgm extension)
- `drizzle/migrations/meta/` - drizzle-kit migration metadata

## Decisions Made

- Better Auth CLI (`npx @better-auth/cli generate`) cannot run without a live DATABASE_URL because it evaluates the drizzle adapter at runtime. Auth tables written manually as pgTable definitions to match Better Auth 1.4's model schema (user/session/account/verification).
- Better Auth's drizzle adapter performs `schema[modelName]` lookup — exported variable names MUST be `user`, `session`, `account`, `verification` (singular, not plural).
- pg_trgm GIN index (`idx_food_items_name_trgm`) appended directly to the generated migration SQL rather than as a separate migration, to avoid drizzle-kit creating a schema diff on subsequent `generate` runs.
- `personalRecords` in tracking.ts references `workoutSets` via top-level import from workout.ts — no lazy reference needed because Drizzle resolves circular schema references at runtime.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Better Auth CLI failed — wrote auth schema manually**
- **Found during:** Task 1 (write auth.ts)
- **Issue:** `npx @better-auth/cli generate` fails because it tries to evaluate the drizzle adapter at import time, which requires a live DATABASE_URL. No `.env.local` exists with real credentials.
- **Fix:** Examined Better Auth 1.4 schema type definitions in node_modules (@better-auth/core/dist/db/schema/*.d.mts) and wrote auth.ts manually as pgTable definitions matching the exact field set (user: id/name/email/emailVerified/image/createdAt/updatedAt; session: id/userId/token/expiresAt/ipAddress/userAgent/createdAt/updatedAt; account: id/userId/accountId/providerId/accessToken/refreshToken/idToken/accessTokenExpiresAt/refreshTokenExpiresAt/scope/password/createdAt/updatedAt; verification: id/identifier/value/expiresAt/createdAt/updatedAt)
- **Files modified:** src/server/db/schema/auth.ts
- **Verification:** `npx tsc --noEmit` exits 0; `npx drizzle-kit generate` produces correct SQL for all 22 tables
- **Committed in:** d325faf (Task 1 commit)

**2. [Rule 1 - Bug] Removed invalid bottom import in tracking.ts**
- **Found during:** Task 1 (write tracking.ts)
- **Issue:** Plan's tracking.ts snippet places `import { workoutSets } from './workout'` at the bottom of the file (after the table using it as a reference), which is not valid TypeScript — imports must be at the top
- **Fix:** Moved `import { exercises, workoutSets } from './workout'` to the top with all other imports
- **Files modified:** src/server/db/schema/tracking.ts
- **Verification:** `npx tsc --noEmit` exits 0
- **Committed in:** d325faf (Task 1 commit)

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug)
**Impact on plan:** Both auto-fixes required for correctness. Functional outcome identical to plan intent. All 22 tables generated correctly with proper RLS and NUMERIC types.

## Issues Encountered

- Better Auth CLI requires live DATABASE_URL to evaluate the drizzle adapter config — resolved by writing auth schema manually from type definitions in node_modules
- The plan's tracking.ts had an invalid bottom-of-file import statement — resolved by moving import to top of file as required by TypeScript

## User Setup Required

**Database migration requires manual configuration before `npx drizzle-kit migrate` can run.**

To apply the migration to Neon:
1. Create `.env.local` from `.env.local.example`
2. Fill in `DATABASE_URL` with your Neon Postgres connection string (format: `postgresql://user:password@ep-xxx.region.aws.neon.tech/fittrack?sslmode=require`)
3. Fill in `BETTER_AUTH_SECRET` (run `openssl rand -base64 32`)
4. Fill in `BETTER_AUTH_URL=http://localhost:3000`
5. Run `npx drizzle-kit migrate` — this applies `drizzle/migrations/0000_lyrical_joshua_kane.sql` to Neon
6. Verify: `node -e "const { neon } = require('@neondatabase/serverless'); require('dotenv').config({ path: '.env.local' }); const sql = neon(process.env.DATABASE_URL); sql\`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name\`.then(rows => console.log('Tables:', rows.map(r => r.table_name).join(', '))).catch(e => console.error(e));"`

Expected table list: ai_conversations, ai_insights, ai_messages, ai_weekly_summaries, body_measurements, body_weight_entries, cardio_sessions, exercises, food_items, meal_entries, meals, personal_records, session, template_exercises, user, account, user_profiles, verification, workout_exercises, workout_sessions, workout_sets, workout_templates

## Next Phase Readiness

- Schema complete — all 22 tables ready for Plan 01-03 (auth middleware) and Plan 01-04 (user profile router)
- drizzle-kit migration SQL fully generated and correct — apply once DATABASE_URL is configured
- Better Auth tables use singular names (user/session/account/verification) — update any references in subsequent plans

---
*Phase: 01-foundation*
*Completed: 2026-02-27*
