# Phase 1: Foundation - Research

**Researched:** 2026-02-26
**Domain:** Next.js 15 App Router scaffolding, Better Auth, Drizzle ORM + Neon, PostgreSQL RLS, tRPC v11, Vercel CI/CD with Neon branching
**Confidence:** HIGH (stack confirmed via live docs), MEDIUM (version-specific gotchas)

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| REQ-AUTH-001 | User can register with email and password | Better Auth emailAndPassword plugin; Drizzle adapter creates users/sessions/accounts tables |
| REQ-AUTH-002 | User can log in with email and password | Better Auth sign-in flow; session stored in Postgres via Drizzle adapter |
| REQ-AUTH-003 | User can log out | Better Auth signOut(); invalidates session row in DB |
| REQ-AUTH-004 | Passwords are hashed; plain-text passwords never stored | Better Auth hashes via bcrypt by default; never exposes hash via API |
| REQ-AUTH-005 | Authenticated session persists across browser reloads | Better Auth httpOnly cookie sessions; persisted in Postgres sessions table |
| REQ-AUTH-006 | Unauthenticated users are redirected to login | Next.js middleware with Better Auth getSessionCookie() check; defense-in-depth in Server Components |
| REQ-AUTH-007 | All user data is isolated per account (no cross-user access) | PostgreSQL RLS on all user-data tables; user_id scoping on every query; Drizzle pgPolicy() |
| REQ-ONBOARD-001 | New user completes onboarding before accessing the app | Middleware checks onboarding_completed flag in session/profile; redirects to /onboarding |
| REQ-ONBOARD-002 | User selects a goal type (lose fat / build muscle / maintain / improve performance) | user_profiles.primary_goal TEXT enum stored; 4 options match ARCHITECTURE.md schema |
| REQ-ONBOARD-003 | User can optionally add free-text detail to describe their goal | user_profiles.goal_description TEXT nullable |
| REQ-ONBOARD-004 | User enters their current (starting) weight | user_profiles.starting_weight_kg NUMERIC(5,2); also seeds first body_weight_entries row |
| REQ-ONBOARD-005 | User enters a target weight | user_profiles.target_weight_kg NUMERIC(5,2) |
| REQ-ONBOARD-006 | User selects their activity level | user_profiles.activity_level TEXT enum (4 levels) |
| REQ-ONBOARD-007 | User selects preferred units (kg/lbs, km/miles) | user_profiles.weight_unit TEXT and distance_unit TEXT; storage always in SI units, display converts |
| REQ-ONBOARD-008 | Onboarding data seeds AI coaching context from day 1 | user_profiles fields fed directly into assembleCoachingContext(); available from first AI call |
| REQ-ONBOARD-009 | User can update onboarding settings from profile page later | user_profiles is a standard Drizzle-updated table; Server Action or tRPC mutation; no special handling needed |
| REQ-NFR-001 | All routes are protected — unauthenticated access redirects to login | Next.js middleware; Better Auth getSessionCookie(); Server Component session checks |
| REQ-NFR-002 | All database queries include user_id scoping | protectedProcedure injects ctx.userId; every query uses WHERE user_id = ctx.userId |
| REQ-NFR-003 | Row-level security enforced at DB layer | Drizzle pgPolicy() + pgTable with RLS; set_config('app.current_user_id') in tRPC middleware |
| REQ-NFR-004 | App is responsive and usable on mobile browsers | Tailwind CSS responsive utilities; mobile-first defaults; no additional library needed |
| REQ-NFR-008 | AI coaching context is pre-aggregated before LLM call | assembleCoachingContext() skeleton laid out in Phase 1 schema; CoachingContext interface defined; real data from Phase 7+ |
</phase_requirements>

---

## Summary

Phase 1 delivers the entire foundation that every subsequent phase builds on: a Next.js 15 App Router monorepo with TypeScript, Tailwind CSS 4, tRPC v11, Drizzle ORM connected to Neon Postgres, Better Auth for authentication, the complete database schema for all 8 phases, PostgreSQL Row-Level Security on all user-data tables, a 3-screen onboarding flow, and a Vercel + Neon CI/CD pipeline with branch-per-PR database isolation.

The technical stack is cohesive and all components have been verified against current documentation. Better Auth is at version 1.4.19 (stable, with v1.5 beta available) and has full Next.js 15 App Router support. Drizzle ORM uses the neon-http adapter for serverless-safe HTTP-based connections. tRPC v11 uses the TanStack React Query integration with a server/client split pattern. Neon provides a native Vercel integration that automatically creates a database branch per preview deployment with zero manual GitHub Actions setup required.

The most important Phase 1 discipline is that the database schema must be complete and correct before any feature work begins. The ARCHITECTURE.md documents 6 load-bearing schema decisions that cause expensive rewrites if deferred: the three-table workout hierarchy, NUMERIC macro storage, denormalized macros at log time, the personal_records materialized table, the ai_insights table (needed from day 1 even though AI is Phase 7), and RLS enabled on every user-data table. Phases 2-8 add features; they do not add schemas.

**Primary recommendation:** Scaffold the project once using `create-next-app`, install all dependencies in a single pass, write the full Drizzle schema (all tables, all indexes, all RLS policies) before implementing any feature, then implement auth + onboarding against that complete schema.

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 15.3+ | Full-stack framework, App Router, Server Actions, streaming | Official stack choice; confirmed stable via live docs 2026-02-24 |
| TypeScript | 5.x | Type safety across full stack | Mandatory; Next.js ships first-class TS support |
| Tailwind CSS | 4.x | Utility-first responsive styling | CSS-first config, automatic content detection, smaller bundle |
| Drizzle ORM | 0.38+ | Type-safe SQL ORM, schema-first | No cold start penalty on Vercel serverless; edge-compatible |
| @neondatabase/serverless | latest | Neon HTTP/WebSocket Postgres driver | Required for Drizzle neon-http adapter in serverless environments |
| drizzle-kit | latest | Schema migrations as plain SQL files | `drizzle-kit generate` + `drizzle-kit migrate`; auditable SQL output |
| Better Auth | 1.4.19 | Self-hosted session auth stored in Postgres | No MAU limits, data ownership, GDPR-friendly; stable as of 2026-02 |
| @trpc/server + @trpc/client | 11.x | End-to-end type-safe RPC layer | Server/client type sharing without codegen; native App Router support |
| @tanstack/react-query | 5.x | Client-side data fetching, caching | Required by tRPC v11 App Router integration |
| zod | 3.x | Runtime schema validation for all inputs | Used by tRPC procedures and Server Actions |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| clsx | 2.x | Conditional className merging | Use in every component with conditional styles |
| tailwind-merge | 2.x | Merge conflicting Tailwind classes | Use alongside clsx via a `cn()` helper |
| date-fns | 3.x | Date manipulation utilities | Formatting dates in UI, computing ranges |
| superjson | 2.x | Serialize Dates/BigInt over tRPC wire | Required by tRPC to handle non-JSON-safe types |
| server-only | latest | Guard server modules from client bundles | Import at top of any file that must stay server-side |
| client-only | latest | Guard client modules from server | Import at top of any file that must stay client-side |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Better Auth | Clerk | Clerk has better DX and prebuilt UI components; costs $0.02/MAU above 10K; choose if velocity beats cost |
| Better Auth | NextAuth v5 (Auth.js) | NextAuth v5 still has instability reports with App Router; Better Auth has cleaner types and active momentum |
| Drizzle ORM | Prisma | Prisma has lower learning curve; 100-500ms cold start penalty on serverless is a dealbreaker for Vercel functions |
| tRPC | Server Actions only | Server Actions work well for simple mutations; tRPC adds type-safe queries and complex multi-step mutations |
| Neon | Supabase DB | Supabase bundles auth+DB+storage; using just the DB means paying for unused features and fighting their SDK nudges |

**Installation — Phase 1 full dependency set:**
```bash
# Core framework (via create-next-app)
npx create-next-app@latest fittrack --typescript --tailwind --eslint --app --src-dir

# Database
npm install drizzle-orm @neondatabase/serverless
npm install -D drizzle-kit

# Auth
npm install better-auth

# tRPC + React Query
npm install @trpc/server @trpc/client @trpc/tanstack-react-query @tanstack/react-query superjson

# Validation
npm install zod

# Utilities
npm install clsx tailwind-merge date-fns server-only client-only

# Dev tooling
npm install -D @types/node @types/react @types/react-dom prettier prettier-plugin-tailwindcss
```

---

## Architecture Patterns

### Recommended Project Structure
```
src/
├── app/                        # Next.js App Router pages
│   ├── (auth)/                 # Route group: login, register (no layout chrome)
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (app)/                  # Route group: authenticated app (with nav layout)
│   │   ├── onboarding/page.tsx # Multi-step onboarding flow
│   │   └── dashboard/page.tsx  # Post-onboarding landing (placeholder in Phase 1)
│   ├── api/
│   │   ├── auth/[...all]/route.ts   # Better Auth handler
│   │   └── trpc/[trpc]/route.ts     # tRPC fetch adapter
│   ├── layout.tsx              # Root layout (providers)
│   └── middleware.ts            # Auth + onboarding guard
├── server/
│   ├── auth.ts                 # Better Auth instance (betterAuth config)
│   ├── db/
│   │   ├── index.ts            # Drizzle db instance (neon-http)
│   │   └── schema/
│   │       ├── auth.ts         # Better Auth tables (users, sessions, accounts)
│   │       ├── profile.ts      # user_profiles
│   │       ├── workout.ts      # exercises, workout_sessions, workout_exercises, workout_sets
│   │       ├── nutrition.ts    # food_items, meals, meal_entries
│   │       ├── tracking.ts     # body_weight_entries, personal_records
│   │       ├── ai.ts           # ai_insights, ai_conversations, ai_messages
│   │       └── index.ts        # Re-export all tables
│   └── api/
│       ├── trpc.ts             # initTRPC, protectedProcedure, context
│       └── routers/
│           ├── _app.ts         # Root appRouter
│           └── user.ts         # userRouter (profile, onboarding)
├── trpc/
│   ├── init.ts                 # initTRPC (shared)
│   ├── query-client.ts         # TanStack Query client config
│   ├── server.tsx              # Server caller + HydrateClient ('server-only')
│   ├── client.tsx              # Client provider ('use client')
│   └── react.tsx               # React hooks
├── components/
│   ├── ui/                     # Shared primitives (Button, Input, Card)
│   └── onboarding/             # OnboardingStep1, OnboardingStep2, OnboardingStep3
├── lib/
│   ├── auth-client.ts          # Better Auth client (createAuthClient)
│   ├── utils.ts                # cn() helper (clsx + tailwind-merge)
│   └── calorie-calc.ts         # TDEE/macro seed calculation from onboarding data
└── types/
    └── index.ts                # Shared TypeScript interfaces
drizzle/
    └── migrations/             # Plain SQL migration files (drizzle-kit output)
drizzle.config.ts               # Drizzle Kit config
```

### Pattern 1: Better Auth Next.js Integration

**What:** Better Auth mounts as a catch-all API route. Sessions are retrieved server-side via `auth.api.getSession()` and client-side via the React client.

**When to use:** Any server component, server action, or middleware that needs the current user.

```typescript
// src/server/auth.ts
// Source: https://www.better-auth.com/docs/installation
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from './db';

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: 'pg' }),
  emailAndPassword: { enabled: true },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    },
  },
});
```

```typescript
// src/app/api/auth/[...all]/route.ts
// Source: https://www.better-auth.com/docs/integrations/next
import { auth } from '@/server/auth';
import { toNextJsHandler } from 'better-auth/next-js';

export const { GET, POST } = toNextJsHandler(auth);
```

```typescript
// Server Component — retrieve session
import { auth } from '@/server/auth';
import { headers } from 'next/headers';

const session = await auth.api.getSession({ headers: await headers() });
if (!session) redirect('/login');
```

```typescript
// src/app/middleware.ts
// Source: https://www.better-auth.com/docs/integrations/next
import { getSessionCookie } from 'better-auth/cookies';
import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);
  if (!sessionCookie) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/(app)/:path*'], // protect app route group
};
```

**CRITICAL — CVE-2025-29927:** Never rely solely on middleware for auth. Always verify session in Server Components and Server Actions. Update Next.js to 15.2.3+ immediately after scaffold.

### Pattern 2: Drizzle ORM + Neon HTTP Adapter

**What:** Drizzle uses Neon's HTTP driver for serverless-safe connections. Schema is defined in TypeScript, migrated via `drizzle-kit generate` + `drizzle-kit migrate`.

**When to use:** All database access. The neon-http driver is preferred for most serverless use cases; neon-websockets for interactive transactions.

```typescript
// src/server/db/index.ts
// Source: https://orm.drizzle.team/docs/connect-neon
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

export const db = drizzle(process.env.DATABASE_URL!, { schema });
```

```typescript
// drizzle.config.ts
import type { Config } from 'drizzle-kit';

export default {
  schema: './src/server/db/schema/index.ts',
  out: './drizzle/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
} satisfies Config;
```

```bash
# Generate migration SQL from schema changes
npx drizzle-kit generate

# Apply migrations (run in CI against Neon branch)
npx drizzle-kit migrate
```

### Pattern 3: tRPC v11 App Router Integration

**What:** tRPC v11 uses TanStack React Query. Server RSCs prefetch via the server caller; client components use React Query hooks. The split prevents duplicate fetches.

**When to use:** All data queries (use tRPC); simple single-step mutations (use Server Actions OR tRPC mutation — pick one and document the boundary).

```typescript
// src/server/api/trpc.ts
// Source: https://trpc.io/docs/client/react/server-components
import { initTRPC, TRPCError } from '@trpc/server';
import { cache } from 'react';
import { auth } from '@/server/auth';
import { headers } from 'next/headers';
import { db } from '@/server/db';
import superjson from 'superjson';

const createContext = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  return { session, db };
});

const t = initTRPC.context<typeof createContext>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.session?.user?.id) {
    throw new TRPCError({ code: 'UNAUTHORIZED' });
  }
  // Set RLS session variable for Postgres
  await ctx.db.execute(
    `SELECT set_config('app.current_user_id', '${ctx.session.user.id}', true)`
  );
  return next({ ctx: { ...ctx, userId: ctx.session.user.id } });
});
```

```typescript
// src/app/api/trpc/[trpc]/route.ts
import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { appRouter } from '@/server/api/routers/_app';

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: '/api/trpc',
    req,
    router: appRouter,
    createContext: () => ({}),
  });

export { handler as GET, handler as POST };
```

### Pattern 4: PostgreSQL RLS with Drizzle

**What:** RLS policies defined inline in Drizzle schema using `pgPolicy()`. The `set_config('app.current_user_id', ...)` call in `protectedProcedure` sets the session context that RLS policies read.

**When to use:** All user-data tables — every table with a `user_id` column must have RLS enabled.

```typescript
// src/server/db/schema/tracking.ts
// Source: https://orm.drizzle.team/docs/rls
import { pgTable, uuid, numeric, date, text, timestamp, pgPolicy } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const bodyWeightEntries = pgTable('body_weight_entries', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  loggedDate: date('logged_date').notNull(),
  weightKg: numeric('weight_kg', { precision: 5, scale: 2 }).notNull(),
  timeOfDay: text('time_of_day').default('morning'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
}, (t) => [
  // RLS policy: users only see their own rows
  pgPolicy('user_isolation', {
    as: 'permissive',
    for: 'all',
    using: sql`user_id = current_setting('app.current_user_id')::uuid`,
    withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
  }),
]);
```

**IMPORTANT:** Drizzle's `pgPolicy()` in table definition automatically enables RLS on the table. You do NOT need a separate `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` statement when using this pattern.

### Pattern 5: Full Database Schema (Phase 1 must define all tables)

**What:** All tables for all 8 phases are defined in the Drizzle schema in Phase 1. Later phases add features using existing tables; they do not add new schema files (except for truly new entities).

**Critical schema decisions — load-bearing, cannot change without migrations:**

```typescript
// src/server/db/schema/profile.ts
export const userProfiles = pgTable('user_profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  displayName: text('display_name'),
  dateOfBirth: date('date_of_birth'),
  biologicalSex: text('biological_sex'),
  heightCm: numeric('height_cm', { precision: 5, scale: 1 }),
  activityLevel: text('activity_level'), // 'sedentary'|'lightly_active'|'moderately_active'|'very_active'
  primaryGoal: text('primary_goal').notNull(), // 'lose_fat'|'build_muscle'|'maintain'|'improve_performance'
  goalDescription: text('goal_description'),
  startingWeightKg: numeric('starting_weight_kg', { precision: 5, scale: 2 }),
  targetWeightKg: numeric('target_weight_kg', { precision: 5, scale: 2 }),
  targetDate: date('target_date'),
  weightUnit: text('weight_unit').default('kg'),     // 'kg' | 'lbs' — display only, store in kg
  distanceUnit: text('distance_unit').default('km'), // 'km' | 'miles' — display only, store in meters
  onboardingCompleted: boolean('onboarding_completed').default(false),
  coachingStyle: text('coaching_style').default('balanced'),
  // Seeded calorie targets (from TDEE calculation at onboarding)
  dailyCalorieTarget: integer('daily_calorie_target'),
  dailyProteinTargetG: numeric('daily_protein_target_g', { precision: 5, scale: 1 }),
  dailyCarbsTargetG: numeric('daily_carbs_target_g', { precision: 5, scale: 1 }),
  dailyFatTargetG: numeric('daily_fat_target_g', { precision: 5, scale: 1 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
}, (t) => [
  pgPolicy('user_isolation', {
    as: 'permissive',
    for: 'all',
    using: sql`user_id = current_setting('app.current_user_id')::uuid`,
    withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
  }),
]);
```

```typescript
// MACRO STORAGE RULE — CRITICAL
// Source: STATE.md decisions, ARCHITECTURE.md section 1.5
// All macro values: NUMERIC(8,3) — NOT integer, NOT real
// quantity_g: NUMERIC(7,2)
// weight for exercises: NUMERIC(6,2)
// Example in meal_entries:
calories:   numeric('calories',   { precision: 6, scale: 1 }).notNull(),  // 2847.3 kcal max
proteinG:   numeric('protein_g',  { precision: 5, scale: 2 }).notNull(),  // 999.99g max
carbsG:     numeric('carbs_g',    { precision: 5, scale: 2 }).notNull(),
fatG:       numeric('fat_g',      { precision: 5, scale: 2 }).notNull(),
quantityG:  numeric('quantity_g', { precision: 7, scale: 2 }).notNull(),  // per-serving amount
```

### Pattern 6: Neon Branch-Per-PR CI/CD

**What:** Neon's native Vercel integration automatically creates a database branch for each PR preview deployment. Each branch is a copy-on-write snapshot of the production database.

**When to use:** This is the CI/CD strategy for all 8 phases. Set up once in Phase 1, maintained throughout.

```
Setup steps (one-time):
1. Create Neon project, note PROJECT_ID
2. Install Neon Vercel integration from Vercel marketplace
3. Connect to Neon project → auto-configures DATABASE_URL per deployment
4. Neon creates branches automatically: main → pr-123 branch on PR open, deletes on merge

For GitHub Actions (migrations only — Neon handles branch creation):
- Run `drizzle-kit migrate` against the Neon branch's DATABASE_URL
- Use NEON_API_KEY + NEON_PROJECT_ID secrets
```

```yaml
# .github/workflows/preview.yml (migration step only)
# Source: https://neon.com/docs/guides/branching-github-actions
name: Preview DB Migration
on:
  pull_request:
    types: [opened, synchronize]

jobs:
  migrate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - name: Get Neon Branch URL
        id: neon
        uses: neondatabase/create-branch-action@v5
        with:
          project_id: ${{ vars.NEON_PROJECT_ID }}
          api_key: ${{ secrets.NEON_API_KEY }}
          branch_name: preview/pr-${{ github.event.pull_request.number }}
      - name: Run migrations
        env:
          DATABASE_URL: ${{ steps.neon.outputs.db_url_with_pooler }}
        run: npx drizzle-kit migrate
```

### Pattern 7: Onboarding Flow (Multi-Step)

**What:** 3-screen onboarding gate. Enforced at middleware level: if `onboarding_completed = false` and path is not `/onboarding`, redirect. Completed in one Server Action that writes all user_profiles fields atomically.

```typescript
// Calorie target seed calculation (Mifflin-St Jeor TDEE)
// src/lib/calorie-calc.ts
export function calculateTDEE(profile: {
  heightCm: number;
  weightKg: number;
  biologicalSex: 'male' | 'female';
  activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
  primaryGoal: 'lose_fat' | 'build_muscle' | 'maintain' | 'improve_performance';
}) {
  // BMR (Mifflin-St Jeor)
  const bmr = profile.biologicalSex === 'male'
    ? 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * 30 + 5   // age assumed 30 if not collected
    : 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * 30 - 161;

  const activityMultipliers = {
    sedentary: 1.2,
    lightly_active: 1.375,
    moderately_active: 1.55,
    very_active: 1.725,
  };
  const tdee = bmr * activityMultipliers[profile.activityLevel];

  // Goal-based calorie adjustment
  const goalAdjustments = {
    lose_fat: -500,
    build_muscle: +250,
    maintain: 0,
    improve_performance: +100,
  };

  return Math.round(tdee + goalAdjustments[profile.primaryGoal]);
}
```

**Note:** If age is not collected in Phase 1 onboarding, use 30 as default for TDEE calculation, or add `date_of_birth` to onboarding step 2. Resolve this design question before implementation.

### Anti-Patterns to Avoid

- **Missing user_id scope on lookups:** Never `findUnique({ where: { id } })` without also `user_id: ctx.userId`. Use `findFirst({ where: { id, userId: ctx.userId } })` — returns null instead of another user's data, attacker learns nothing.
- **Middleware-only auth (CVE-2025-29927):** Middleware cookie check is for UX redirect only. Always call `auth.api.getSession()` in Server Components and Server Actions before accessing data.
- **Schema split across phases:** Define ALL tables in Phase 1 Drizzle schema. Adding tables in Phase 4 that have foreign keys into Phase 1 tables creates migration headaches and cross-phase dependencies.
- **Offset pagination:** Never use `SKIP N TAKE M` (offset) for workout history. Use cursor-based pagination from day 1.
- **Prisma instead of Drizzle:** If any team member installs Prisma "for one feature," the cold start penalty affects all Vercel functions. Enforce Drizzle-only via package.json `postinstall` check if needed.
- **tRPC client in Server Components:** Import from `@/trpc/server` (not `@/trpc/react`) in Server Components. The server module uses `createHydrationHelpers` and is safe for RSC.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Session management, cookie handling, password hashing | Custom JWT/session logic | Better Auth | bcrypt, rotation, httpOnly cookies, CSRF — all edge cases handled |
| Database migrations | Manual SQL files with version numbers | drizzle-kit generate + migrate | Tracks schema drift, generates reversible SQL, integrates with CI |
| Input validation at API boundary | Manual type checks | Zod schemas on tRPC procedures | Runtime safety + TypeScript inference in one |
| Route protection | Custom auth middleware from scratch | Better Auth getSessionCookie() + Next.js middleware | Handles cookie parsing, CSRF token, session expiry |
| TDEE macro calculation | Complex nutrition science logic | The formulas are simple (Mifflin-St Jeor × activity × goal adjustment) — hand-roll is fine here | Exception to the rule: these formulas are 5 lines of arithmetic |
| Branch-per-PR database isolation | Custom Docker setup | Neon native Vercel integration | Copy-on-write snapshot, instant, zero config after initial setup |
| Class name merging | Custom string concatenation | clsx + tailwind-merge via `cn()` | Handles conditional classes and Tailwind specificity conflicts |

**Key insight:** In auth especially, the attack surface is too large to hand-roll. Better Auth covers CSRF, session fixation, cookie security flags, bcrypt cost factors, and token rotation — each of which is a standalone vulnerability if implemented incorrectly.

---

## Common Pitfalls

### Pitfall 1: CVE-2025-29927 — Middleware Auth Bypass
**What goes wrong:** Developer implements route protection only in `middleware.ts`. Attackers send `x-middleware-subrequest` header to bypass middleware entirely.
**Why it happens:** Middleware is the obvious "one place" to add auth checks. It feels complete.
**How to avoid:** Defense-in-depth. Middleware = UX redirect for anonymous users. Server Components/Actions = actual data access guard. Both must call `auth.api.getSession()`.
**Warning signs:** Any Server Component fetching user data without calling `getSession()` first.

### Pitfall 2: Schema Migration Debt
**What goes wrong:** Phase 1 defines only auth + profile tables. Phase 3 adds nutrition tables. Phase 3 nutrition tables reference exercises from Phase 2. Later, data type change needed (INTEGER to NUMERIC for macros). Now you're migrating production data with active users.
**Why it happens:** It feels premature to define tables for features 6 phases away.
**How to avoid:** Define all tables in Phase 1 schema. For tables not yet used, add them but leave them empty. Future phases add data, not schema. The ARCHITECTURE.md schema is comprehensive enough to define the full structure now.
**Warning signs:** Any new `pgTable()` definition added in Phase 2 or later that could have been anticipated.

### Pitfall 3: RLS Not Applied to New Tables
**What goes wrong:** Developer adds a new table in Phase 2 or 3 and forgets `pgPolicy()`. RLS is enabled on old tables but not new ones. A bug bypasses application-layer filter; users can read each other's new data.
**Why it happens:** RLS was set up in Phase 1 and isn't top-of-mind during feature work.
**How to avoid:** Every `pgTable()` with a `user_id` column MUST include a `pgPolicy()`. Add an ESLint custom rule or code review checklist item. Run the automated data isolation test (User B cannot access User A's data by ID) against every new table.
**Warning signs:** A `pgTable()` definition with `userId` but no `pgPolicy()` in the table options array.

### Pitfall 4: App Router Cache and Auth State
**What goes wrong:** User logs out, but navigation to a protected route succeeds because the Next.js App Router has cached the route response.
**Why it happens:** Next.js App Router caches routes by default.
**How to avoid:** Call `router.refresh()` in the `onSessionChange` callback of the Better Auth client. This forces the router cache to clear.
**Warning signs:** User can navigate to protected pages after logout without a full page reload.

### Pitfall 5: tRPC Server vs Client Import Confusion
**What goes wrong:** Developer imports from `@/trpc/react` (the client module) inside a Server Component. Results in "useState cannot be used in RSC" errors or hydration mismatches.
**Why it happens:** Two tRPC modules with similar APIs (`server.tsx` and `client.tsx`/`react.tsx`) are easy to confuse.
**How to avoid:** The `server.tsx` module has `import 'server-only'` at the top — if accidentally imported in a client component, it will throw at build time. The `client.tsx` module has `'use client'` directive. These guards prevent the most common mistakes.
**Warning signs:** Import paths; always use `@/trpc/server` in Server Components, `@/trpc/react` in Client Components.

### Pitfall 6: Better Auth Tables Conflict With Custom Schema
**What goes wrong:** Developer defines a `users` table in custom Drizzle schema. Better Auth's Drizzle adapter also creates a `users` table. Migrations fail or table definitions conflict.
**Why it happens:** Better Auth manages its own tables (`users`, `sessions`, `accounts`, `verifications`). These overlap with what developers naturally want to define.
**How to avoid:** Let Better Auth own its core tables. Define `user_profiles` as a separate table with a FK to `users.id`. Do NOT redefine `users` — reference Better Auth's generated schema instead. Run `npx @better-auth/cli generate` to get the Better Auth schema file and import it.
**Warning signs:** Drizzle migration errors about table already existing, or type errors when joining against auth tables.

### Pitfall 7: TDEE Calculation Without Age
**What goes wrong:** Onboarding collects weight, height, activity level, sex — but not age. The Mifflin-St Jeor formula requires age. Using a hardcoded default (e.g., 30) produces systematically wrong calorie targets for users who are 20 or 60.
**Why it happens:** Age feels like a sensitive field; developers skip it to simplify onboarding.
**How to avoid:** Either collect date_of_birth in onboarding (recommended — add to step 2), or clearly label calorie targets as "estimated" and prompt users to verify. Document the assumption.
**Warning signs:** `calorie-calc.ts` using a constant for age.

---

## Code Examples

Verified patterns from official sources:

### Better Auth: Drizzle Adapter Setup
```typescript
// src/server/auth.ts
// Source: https://www.better-auth.com/docs/adapters/drizzle
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from './db';

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: 'pg' }),
  emailAndPassword: { enabled: true },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    },
  },
});

// Better Auth CLI generates schema migrations:
// npx @better-auth/cli generate
// This outputs Drizzle schema for: users, sessions, accounts, verifications tables
```

### Drizzle ORM: Neon HTTP Connection
```typescript
// src/server/db/index.ts
// Source: https://orm.drizzle.team/docs/connect-neon
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

export const db = drizzle(process.env.DATABASE_URL!, { schema });
export type DB = typeof db;
```

### tRPC v11: App Router Setup (Key Files)
```typescript
// src/trpc/query-client.ts
// Source: https://trpc.io/docs/client/react/server-components
import { QueryClient, defaultShouldDehydrateQuery } from '@tanstack/react-query';
import superjson from 'superjson';

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30 * 1000, // CRITICAL: prevents immediate refetch after SSR hydration
      },
      dehydrate: {
        serializeData: superjson.serialize,
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) || query.state.status === 'pending',
      },
      hydrate: {
        deserializeData: superjson.deserialize,
      },
    },
  });
}
```

### PostgreSQL RLS: Drizzle Policy Definition
```typescript
// Source: https://orm.drizzle.team/docs/rls
import { pgTable, pgPolicy, uuid, text, timestamp } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const userProfiles = pgTable('user_profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  // ... other fields
}, (t) => [
  pgPolicy('user_isolation', {
    as: 'permissive',
    for: 'all',
    // Policy reads session variable set by protectedProcedure
    using: sql`user_id = current_setting('app.current_user_id')::uuid`,
    withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
  }),
]);
// Note: pgPolicy() automatically enables RLS on the table in Drizzle
```

### Onboarding Gate in Middleware
```typescript
// src/app/middleware.ts
import { getSessionCookie } from 'better-auth/cookies';
import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_PATHS = ['/login', '/register', '/api/auth'];
const ONBOARDING_PATH = '/onboarding';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some(p => pathname.startsWith(p));

  if (isPublic) return NextResponse.next();

  const sessionCookie = getSessionCookie(request);
  if (!sessionCookie) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // NOTE: Cookie check only — full session validation happens in Server Components
  // Onboarding completion check: read from session claims or profile
  // If onboarding not complete and not on /onboarding, redirect there
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
```

### All Critical DB Indexes (Define in Phase 1)
```typescript
// Add to each table definition in Drizzle schema as index() calls
// Source: ARCHITECTURE.md section 5.1

// In workout.ts schema file
import { index } from 'drizzle-orm/pg-core';

// Composite index for workout history (most common query pattern)
index('idx_workout_sessions_user_date').on(workoutSessions.userId, workoutSessions.startedAt),
index('idx_workout_exercises_user_exercise').on(workoutExercises.userId, workoutExercises.exerciseId),
index('idx_workout_sets_exercise').on(workoutSets.workoutExerciseId),

// In nutrition.ts schema file
index('idx_meals_user_date').on(meals.userId, meals.loggedDate),
index('idx_meal_entries_meal').on(mealEntries.mealId),

// In tracking.ts schema file
index('idx_body_weight_user_date').on(bodyWeightEntries.userId, bodyWeightEntries.loggedDate),
index('idx_ai_insights_user_unread').on(aiInsights.userId, aiInsights.isRead, aiInsights.generatedAt),
```

```sql
-- Food trigram index for fuzzy search (run as raw SQL in migration)
-- Source: ARCHITECTURE.md section 5.1
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_food_items_name_trgm ON food_items USING gin (name gin_trgm_ops);
```

### Environment Variables Required for Phase 1
```bash
# Neon Postgres (from Neon dashboard)
DATABASE_URL=postgresql://user:password@ep-xxx.us-east-1.aws.neon.tech/fittrack?sslmode=require

# Better Auth
BETTER_AUTH_SECRET=<32-char random: openssl rand -base64 32>
BETTER_AUTH_URL=http://localhost:3000

# Google OAuth (optional in Phase 1; include for completeness)
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxx

# These are set automatically by Neon Vercel integration per deployment:
# DATABASE_URL (overwritten per environment — main, branch, preview)
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| NextAuth v4 / Passport.js | Better Auth 1.x | 2024 | Self-hosted sessions with proper TypeScript types; no MAU limits |
| Prisma ORM | Drizzle ORM | 2023-2024 | Eliminates serverless cold start; SQL-like API preferred for complex queries |
| tRPC with Pages Router adapter | tRPC v11 with TanStack Query + App Router | tRPC 11 (2024) | Server prefetch + client hydration pattern replaces HOC wrapper |
| Manual GitHub Actions for DB branches | Neon native Vercel integration | 2024 | Zero-config branch-per-preview; no workflow YAML needed |
| Tailwind CSS 3 (JS config) | Tailwind CSS 4 (CSS-first config) | Jan 2025 | @theme directive in CSS, no tailwind.config.js needed |
| `create-next-app` with Pages Router | App Router default | Next.js 13+ | All new features (Server Actions, streaming, `"use cache"`) are App Router only |

**Deprecated/outdated:**
- NextAuth v5 (Auth.js): Still in beta instability for App Router; Better Auth is the active-development alternative
- Prisma in serverless: Do not use — binary engine cold start is a real performance cost on Vercel functions
- `pages/_middleware.ts` (old middleware location): Moved to `src/app/middleware.ts` or root `middleware.ts`
- `getServerSideProps` / `getStaticProps`: Pages Router only; use Server Components or `generateStaticParams` in App Router
- tRPC `createTRPCNext()` HOC pattern: Pages Router only; App Router uses `createHydrationHelpers` + `createTRPCClient`

---

## Open Questions

1. **Should onboarding collect date_of_birth or use a default age for TDEE?**
   - What we know: Mifflin-St Jeor formula requires age for accurate BMR. Using age=30 as default creates systematic errors for users outside 25-35 range.
   - What's unclear: Whether users will object to sharing age, and whether calorie precision matters enough in Phase 1 to warrant the extra field.
   - Recommendation: Collect date_of_birth as an optional field in onboarding step 2. If not provided, use 30 as default and label calorie target as "estimated." This avoids accuracy concerns without blocking onboarding.

2. **Server Actions vs tRPC for onboarding mutations**
   - What we know: STATE.md decision: "Server Actions for simple single-step mutations; tRPC for queries and multi-step mutations." Onboarding save is a single form submission writing to user_profiles.
   - What's unclear: Whether the 3-step flow is one atomic Server Action (save everything at the end) or progressive saves per step.
   - Recommendation: Use a single Server Action on final step submission. Store intermediate onboarding state in React state (no DB writes until complete). This simplifies rollback and avoids partial profile states.

3. **Google OAuth in Phase 1 or deferred?**
   - What we know: SUMMARY.md notes Google OAuth reduces signup drop-off ~40%. Better Auth social providers require `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
   - What's unclear: Whether Google OAuth is in scope for Phase 1 (the deliverables list says "register, login, logout, session persistence, route protection" without specifying OAuth).
   - Recommendation: Include Google OAuth in Phase 1 (deliverable 01-03). It's 3 lines of Better Auth config plus Google Cloud Console setup. Deferring it means a second auth deployment and an unnecessary gap between phases.

4. **How to enforce onboarding_completed check without hitting the DB on every middleware call**
   - What we know: Middleware cannot do DB queries in the Edge runtime without the Node.js runtime flag (experimental in Next.js 15.2). Cookie-only checks don't read profile data.
   - What's unclear: The cleanest pattern for checking onboarding status server-side without a DB round-trip per request.
   - Recommendation: Store `onboarding_completed` as a claim in the Better Auth session cookie (via session plugin or custom field). Update the session claim when onboarding completes. Middleware reads the cookie claim (no DB call). The Server Component that renders `/onboarding` double-checks via DB query.

---

## Sources

### Primary (HIGH confidence)
- Better Auth official docs — https://www.better-auth.com/docs/integrations/next — Next.js integration, fetched 2026-02-26
- Better Auth installation — https://www.better-auth.com/docs/installation — Setup steps, Drizzle adapter, fetched 2026-02-26
- Better Auth npm — https://www.npmjs.com/package/better-auth — Confirmed v1.4.19 stable, v1.5.0-beta available
- Drizzle ORM Neon docs — https://orm.drizzle.team/docs/connect-neon — Neon HTTP adapter setup, fetched 2026-02-26
- Drizzle ORM RLS docs — https://orm.drizzle.team/docs/rls — pgPolicy() pattern, fetched 2026-02-26
- tRPC RSC docs — https://trpc.io/docs/client/react/server-components — App Router setup, fetched 2026-02-26
- Neon branching GitHub Actions — https://neon.com/docs/guides/branching-github-actions — PR branch workflow, fetched 2026-02-26
- Next.js official docs — https://nextjs.org/docs (version 16.1.6, retrieved 2026-02-24)

### Secondary (MEDIUM confidence — WebSearch verified)
- CVE-2025-29927 Next.js middleware bypass — WorkOS blog 2026, confirmed by multiple sources: always verify auth at data layer, not just middleware
- Neon native Vercel integration for branch-per-PR — https://neon.com/blog/neon-vercel-native-integration — Zero-config setup confirmed
- Tailwind CSS 4 setup — https://tailwindcss.com/docs/guides/nextjs — CSS-first config, `@tailwindcss/postcss` package
- Better Auth 1.4 release — https://www.better-auth.com/blog/1-4 — Cookie chunking, ESM, JWE cookie cache

### Tertiary (LOW confidence)
- Project's prior ARCHITECTURE.md and STACK.md (training data through Aug 2025, but consistent with 2026 live docs)

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — Better Auth 1.4.19 and Drizzle+Neon confirmed via live docs 2026-02-26
- Architecture: HIGH — Schema patterns from ARCHITECTURE.md confirmed as standard; RLS pattern verified against Drizzle live docs
- tRPC setup: HIGH — Fetched tRPC RSC docs directly; v11 App Router patterns confirmed
- Pitfalls: HIGH — CVE-2025-29927 is a confirmed March 2025 vulnerability, multiple sources; schema pitfalls from ARCHITECTURE.md are implementation-proven
- CI/CD: HIGH — Neon native Vercel integration confirmed; GitHub Actions workflow pattern from official Neon docs

**Research date:** 2026-02-26
**Valid until:** 2026-03-26 (30 days — Better Auth and tRPC are active but relatively stable; verify versions before implementing)
