# Project Research Summary

**Project:** FitTrack AI
**Domain:** Multi-user fitness webapp — workout tracking, nutrition logging, weight tracking, AI coaching
**Researched:** 2026-02-26
**Confidence:** HIGH (stack, architecture, pitfalls), MEDIUM (feature prioritization, AI patterns)

---

## Executive Summary

FitTrack AI occupies a well-defined but crowded market: fitness apps that try to do everything (workout + nutrition + weight + AI) and fail because they compromise on all three pillars individually. The clear market gap, confirmed by cross-app pain point analysis, is a product that tracks all three data types with genuine quality and then surfaces AI coaching that is *grounded in the user's actual data* rather than delivering generic LLM responses. The entire product hypothesis rests on this: users who currently run three apps (Hevy for workouts, MyFitnessPal for food, Happy Scale for weight) will consolidate into one if the unified experience is as good as the specialists. This is a high bar. It means the workout logging UX must be as fast as Hevy, the food database must be as accurate as Cronometer, and the AI must be meaningfully smarter than MFP Premium's hollow chatbot.

The recommended approach is a Next.js 15 App Router monorepo deployed on Vercel, backed by PostgreSQL on Neon with Drizzle ORM, using Better Auth for session management and Anthropic Claude 3.5 Sonnet (via Vercel AI SDK) for both meal photo parsing and coaching. This stack is cohesive: every layer was chosen to work well with every other layer, and there are no impedance mismatches. The key architectural bets are: (1) Server Actions over a separate API for mutations, (2) tRPC for typed queries, (3) a structured context assembly layer between the database and the LLM that prevents token blowout, and (4) food stored normalized to per-100g with macros denormalized at log time. These are the decisions that will either hold or fail as users accumulate data.

The highest-risk areas are AI cost management, data privacy (health data is legally sensitive), and UX logging friction. AI costs can spiral immediately if raw data rows are sent to the LLM — a `build_ai_context()` aggregation function must exist before any LLM call happens. Data privacy requires Row-Level Security at the database layer, not just application-level filtering. Logging friction is a silent killer: if it takes more than 60 seconds to log a known workout routine, users abandon the habit within 3 weeks. These three risks are all preventable if addressed in the schema and architecture phase, before a single UI screen is built.

---

## Key Findings

### Recommended Stack

The stack is opinionated and complete. All choices reinforce each other and there are no circular dependencies between selections. The most important call is the Drizzle over Prisma decision for ORM: Prisma's binary engine adds 100-500ms cold start penalty per Vercel function invocation, which is unacceptable for food search and AI endpoints. Drizzle is pure JavaScript and pays no cold start tax. Similarly, Better Auth over Clerk preserves data ownership and eliminates per-MAU cost at scale — critical for a health app where data sovereignty matters.

The two technology choices that carry the most uncertainty and need validation at start of implementation are Better Auth's current stability (launched 2024, rapidly maturing but newer than NextAuth) and Recharts' React 19 compatibility in the current release. Both should be verified against their latest changelogs before committing.

**Core technologies:**

| Layer | Choice | Why |
|-------|--------|-----|
| Framework | Next.js 15.3 (App Router) | SSR, Server Actions, streaming — covers all rendering needs without a separate backend |
| Language | TypeScript 5.x | End-to-end type safety, mandatory |
| Styling | Tailwind CSS 4.x | Co-located utility classes, fast iteration |
| Database | PostgreSQL 17 on Neon | Relational fit for fitness data, serverless branching per PR, built-in PgBouncer |
| ORM | Drizzle ORM 0.38+ | No cold start penalty, SQL-like API, edge-compatible |
| Auth | Better Auth 1.x | Self-hosted sessions in your own DB, no MAU limits, GDPR-friendly data ownership |
| AI orchestration | Vercel AI SDK 4.x | Provider-agnostic streaming, useChat hook, native Next.js integration |
| AI model | Claude 3.5 Sonnet | Best vision+text ratio for meal parsing, 200K context for coaching history |
| Food database | USDA FoodData Central (primary) + Open Food Facts (barcode/secondary) | Free, no licensing headaches, high accuracy |
| File storage | Cloudflare R2 | Zero egress fees, S3-compatible, generous free tier |
| Hosting | Vercel Pro + Neon | Best Next.js DX, preview deploys pair with Neon DB branching |
| Charting | Recharts 2.x | React-native SVG, SSR-safe, composable API, responsive out of the box |

**Conflict to resolve:** ARCHITECTURE.md recommends tRPC as the API layer. STACK.md recommends Server Actions for mutations and Route Handlers for streaming/webhooks, explicitly rejecting tRPC. These are compatible — use Server Actions for simple mutations, tRPC for typed queries, and Route Handlers for streaming AI. However, the team must pick one primary pattern for mutations and document it before building Phase 1 to avoid an inconsistent codebase. Recommendation: use Server Actions for simple forms (log weight, log set), tRPC for queries and complex mutations (start workout session, complete workout with PR check).

### Expected Features

The feature landscape is well-documented. The competitive gap FitTrack AI targets is real and not well-served by any existing app. MyFitnessPal is bloated and data-inaccurate. Hevy has no food. Cronometer has weak workouts. The unified app with good AI is genuinely unclaimed territory.

**Must have at launch (P0 — app is broken without these):**

- Email + Google OAuth authentication — Google OAuth reduces signup drop-off ~40%
- 3-screen onboarding: goal selection → profile basics → calorie target reveal
- Workout logging with exercise library (~300 exercises), previous session inline display, set completion checkboxes
- Rest timer with auto-start on set completion (lifters will leave without it)
- Workout history with PR detection (auto-computed, materialized table — not on-demand scan)
- Workout templates / routines (template-first start flow; dramatically reduces logging time)
- Food search with USDA data, fuzzy matching, recent foods + favorites
- Barcode scanning via Open Food Facts (not a nice-to-have; absence is a deal-breaker for packaged food users)
- Daily macro tracking with calorie remaining displayed prominently
- Body weight logging with 7-day smoothed trend chart (raw daily chart causes user abandonment)
- AI coach chat grounded in the user's last 30 days of data (generic LLM with no user context is worthless)
- 2-3 proactive AI insight cards per week surfaced on the dashboard
- Dashboard with unified today view: calories remaining, today's workout, weight trend, AI insight card
- Mobile-responsive UI (most logging happens on phone at the gym)
- Water tracking (low effort, broadly expected)

**Should have (P1 — ship with if possible; meaningful retention impact):**

- Workout frequency heatmap (GitHub-style contribution graph — visual streak retention)
- Strength progression chart per exercise (line chart of 1RM estimates over time)
- Macro compliance bar chart per day (hit/miss vs. target)
- Volume per muscle group chart (weekly sets per muscle — reveals imbalances)
- Meal templates ("my usual breakfast" — one-tap log of saved meal combos)
- Natural language food logging ("I had a chicken sandwich") — reduces logging friction
- Weight trend with goal line and expected-rate-of-loss projection

**Defer to v2 (good, but not hypothesis-critical):**

- Meal photo → macros (AI vision) — high complexity, validate manual logging first
- Custom exercises — standard library covers >90% of users
- Macro cycling (training vs. rest day targets) — intermediate feature
- Cardio-specific analytics (pace trends, HR zone breakdown)
- Notification-based proactive AI push (PWA notifications are complex; dashboard cards work first)
- Body measurement tracking, progress photos
- Social features, wearable integrations, native mobile apps (explicitly out of scope)

**Critical anti-features to avoid:**

Building social features, a macro calculator wizard, or gamification (badges/streaks) before core tracking is stable will bloat scope and dilute focus. The product hypothesis is about unified data + AI coaching, not social engagement or streaks.

### Architecture Approach

The architecture is well-designed and cohesive. The data model correctly separates the exercise catalog (global definitions) from workout sessions (per-user instances) from sets (per-exercise within a session) — a three-level hierarchy that prevents the single most common fitness app schema mistake. Food is normalized to per-100g with macros denormalized at log time, which preserves historical accuracy when external food data is refreshed. The AI architecture uses a structured `CoachingContext` object (capped at ~4,000 tokens) assembled from database aggregates rather than raw rows — this is the critical design decision that keeps AI costs from spiraling.

The architecture correctly calls for PostgreSQL Row-Level Security as a defense-in-depth layer against IDOR vulnerabilities (Pitfall C2), cursor-based pagination to avoid performance degradation at scale, and a materialized `personal_records` table to serve PR queries without full-history scans.

**Major components and responsibilities:**

1. **Next.js App Router** — Full-stack framework. Server Components for read views (dashboard, history). Server Actions for simple mutations (log weight, mark set complete). Route Handlers for streaming AI chat and file uploads.
2. **tRPC routers** — Typed API layer organized by domain: `workoutRouter`, `nutritionRouter`, `bodyWeightRouter`, `exerciseRouter`, `aiRouter`, `userRouter`. Every procedure is a `protectedProcedure` with user ID injected by middleware.
3. **Drizzle ORM + Neon PostgreSQL** — Schema-first, SQL-like queries. Database branches per PR for migration testing.
4. **AIService / Context Assembly** — `assembleCoachingContext(userId)` produces a capped structured summary. Never passes raw rows to the LLM. Cached and invalidated on new log entries.
5. **InsightJobRunner** — Nightly cron job generates proactive AI insights per active user. Dashboard reads from the `ai_insights` table (instant, no LLM call on page load).
6. **FoodSearchService** — Abstracts USDA FDC + Open Food Facts. Two-tier cache: local PostgreSQL `food_items` table (persistent, 7-day TTL for re-fetch), optional Redis for hot searches.
7. **Cloudflare R2** — Meal photo storage via S3-compatible client. Presigned URLs for upload, CDN delivery for display.
8. **Better Auth** — Session management. Sessions stored in your PostgreSQL database. httpOnly cookies, refresh token rotation.

**Data model decisions that are load-bearing (must get right before building):**

- `exercises` (catalog definitions) vs. `workout_exercises` (session instance) vs. `workout_sets` (individual set) — three separate tables, never collapsed
- `food_items` stores per-100g values; `meal_entries` stores `quantity_g` + denormalized macros at log time
- `personal_records` is a materialized table updated post-session, never computed on the fly
- All user-data tables have `user_id` as both a FK and a WHERE clause requirement; RLS enforces this at DB level
- `ai_insights` stores pre-generated coaching content; dashboard never blocks on LLM API
- `body_weight_entries` stores raw weigh-ins; 7-day rolling average computed in application layer on query

### Critical Pitfalls

**The Three Rules (from PITFALLS.md — if you do nothing else):**

1. **Separate exercise definitions from workout instances.** The `exercises` table holds canonical definitions. The `workout_sets` table holds logged instances. Conflating them (Pitfall C1) means renaming an exercise corrupts all historical data. Design both tables before writing any code.

2. **Enforce data ownership at the database layer.** PostgreSQL RLS is mandatory, not optional. Application-layer `user_id` filters are the primary guard; RLS is the safety net that catches bugs. A single missing `WHERE user_id = $userId` clause on a health data endpoint is a HIPAA-adjacent privacy breach (Pitfall C2). Write automated tests that verify User B cannot access User A's data by resource ID.

3. **Aggregate before the AI, always.** Build `build_ai_context(userId)` before writing a single LLM call. The function produces a structured summary under 4,000 tokens, cached and invalidated on new logs. Without this, 6 months of user data at 4 sessions/week exceeds 100K tokens per query — costs blow up to $10-20/user/month in tokens alone (Pitfall C4). This is not a Phase 2 optimization; it must be in the v1 architecture.

**Other critical pitfalls:**

4. **AI must never generate macro numbers from training data.** Claude and GPT are confidently wrong about food macros by 20-50%. Hard rule: all macro data flows from USDA FoodData Central or Open Food Facts, never from LLM generation. The AI's system prompt must explicitly state it cannot answer nutrition questions from memory (Pitfall C5).

5. **Logging friction kills habits.** If logging a known workout takes more than 60 seconds, users stop within 3 weeks. Previous session weight/reps must auto-populate. Recent exercises must appear first. Set completion must be a single tap. Build the logging flow with a stopwatch and test it against this constraint before shipping (Pitfall M1).

**Moderate pitfalls to design around:**

- Store macros as `NUMERIC(8,3)`, not `INTEGER` — rounding on insert creates systematic calorie errors (Pitfall M3)
- Offline support for active workout sessions is non-negotiable — gym cell signal is unreliable; log to local state first, sync on reconnect (Pitfall M2)
- Add all performance indexes before going live, not as a "scale when needed" task — the indexes listed in ARCHITECTURE.md section 5.1 are mandatory from day one (Pitfall M8)
- Don't build a perfect food database before the logging UI exists — start with USDA SR Legacy (~8K foods), build the UI, then expand (Pitfall m4)

---

## Implications for Roadmap

The feature dependency graph from FEATURES.md makes the phase order unambiguous:

```
Auth → everything
Goal/onboarding → AI coaching, calorie targets
Food database → food search → nutrition logging
Exercise library → workout logging → history, PRs, templates
Weight logging → weight chart → AI context
[All three logging pillars] → AI cross-domain coaching
```

Nothing can be built before auth. AI coaching can't be useful until there is logged data for it to reason about. The meal photo feature is blocked on the food logging UX being validated first. This gives us a natural phase structure.

### Phase 1: Foundation (Auth + Data Model + Infrastructure)

**Rationale:** Nothing works without this. Schema mistakes are the most expensive to fix later. Get the data model right before writing any features. This phase has no user-visible output except a working login screen.

**Delivers:** Working auth, complete PostgreSQL schema, Drizzle ORM setup, Neon DB with branching, Vercel deployment, CI/CD pipeline with database migrations.

**Addresses:** Google OAuth + email/password auth, 3-screen onboarding flow, user profile and goal storage, calorie target calculation and display.

**Must get right (no second chances):**
- The three-table workout hierarchy (exercises / workout_exercises / workout_sets)
- Macro storage precision (NUMERIC, not INTEGER)
- All performance indexes from ARCHITECTURE.md section 5.1
- Row-Level Security enabled on all user-data tables
- `personal_records` table in schema from day one (not added later)

**Research flag:** Standard patterns. No additional research needed — schema design is well-documented.

### Phase 2: Core Workout Logging

**Rationale:** Workout logging is the highest-engagement feature for the target demographic (gym users). It must be excellent before nutrition — a mediocre workout logger will shed users before they ever see the nutrition features. This phase validates the Hevy-equivalent experience.

**Delivers:** Full workout logging (strength + cardio), exercise library with ~300 exercises, template/routine system, previous session display, rest timer, workout history, PR detection (using the materialized table from Phase 1), and strength progression charts.

**Addresses (P0/P1 features):** All workout-related table stakes plus the workout frequency heatmap and strength progression chart.

**Avoids:** Pitfall M1 (logging friction) — build with stopwatch, target 60-second log time for known routine. Pitfall C1 (conflating definition/instance) — already handled in schema from Phase 1.

**Research flag:** Standard patterns — Hevy and Strong are well-documented references. No additional research needed.

### Phase 3: Nutrition Logging + Food Database

**Rationale:** Food is the second pillar. It can be built in parallel with workout logging conceptually, but sequentially it makes sense after workout logging is stable — the patterns are similar (log entry, history, search) and team can reuse component patterns. Nutrition is where the most pitfalls concentrate.

**Delivers:** Food search with USDA FDC data (imported subset) + Open Food Facts, barcode scanning, meal logging with meal types, daily macro summary with calorie remaining, recent foods + favorites, meal templates, 7-day macro compliance chart.

**Addresses (P0/P1 features):** All nutrition-related table stakes. Water tracking ships here (trivially low effort).

**Avoids:**
- Pitfall M3 (macro rounding): NUMERIC storage enforced in Phase 1 schema
- Pitfall M4 (user-submitted data quality): USDA-verified data as primary, source-labeled entries
- Pitfall M5 (no portion flexibility): `food_serving_units` table with conversion factors per food
- Pitfall m1 (barcode as afterthought): barcode scanning is in scope for this phase, not deferred
- Pitfall m2 (food search rate limits): PostgreSQL `food_items` cache + `pg_trgm` index for local search; debounced input

**Research flag:** Open Food Facts API format should be verified against current docs before implementation. USDA FoodData Central bulk download process should be confirmed. Both are free services that may have changed endpoint structures.

### Phase 4: Weight Tracking + Dashboard Unification

**Rationale:** Weight logging is technically simple (one table, one chart), but the dashboard unification — bringing all three pillars into a single "today" view — is the product's core hypothesis in visual form. This phase is what makes FitTrack AI feel different from running three separate apps.

**Delivers:** Body weight logging, 7-day smoothed weight trend chart with goal weight line, dashboard today view (calories remaining + today's workout + weight trend + quick-log shortcuts), unified data visible together for the first time.

**Addresses (P0 features):** Weight log, trend chart, mobile-responsive dashboard layout.

**Avoids:** Pitfall M7 (unsmoothed weight chart) — 7-day rolling average is mandatory from day one, not a later addition.

**Research flag:** Standard patterns. The 7-day SMA and EWMA algorithms are well-documented. No additional research needed.

### Phase 5: AI Coaching Layer

**Rationale:** The AI features require data to be useful. This phase comes after all three logging pillars are stable. Building AI before data is a cart-before-horse mistake — generic LLM with no user context is the primary complaint about every competitor's AI feature. By Phase 5, users have real logged data and the AI will be immediately impressive.

**Delivers:**
- `assembleCoachingContext(userId)` aggregation function (the most critical piece of infrastructure in the whole product)
- AI coaching chat with streaming SSE responses, grounded in user's actual data
- Nightly cron job for proactive AI insight generation
- AI insight cards on dashboard (pre-generated, zero LLM latency on page load)
- System prompt enforcing data-specific advice and prohibiting macro hallucination
- Token count logging and alerting if any request exceeds 8,000 tokens

**Avoids:**
- Pitfall C4 (context window blowout): `build_ai_context()` is the whole point of this phase — structured summaries, not raw rows
- Pitfall C5 (hallucinated macros): system prompt explicitly prohibits macro generation; all food data from database
- Pitfall m5 (deload week misinterpretation): deload tagging in the context builder
- Pitfall m6 (generic AI advice): prompt requires named exercises, specific weights, specific dates in every response

**Research flag:** This phase needs dedicated research before implementation. AI cost estimation, current Claude 3.5 Sonnet pricing, streaming patterns in Next.js App Router, and the Vercel AI SDK's current streaming implementation should all be verified against live documentation. The AI patterns are evolving rapidly and training-data knowledge may be stale.

### Phase 6: AI Vision (Meal Photo Parsing)

**Rationale:** The meal photo feature is technically the most complex feature in the product. It requires an image upload pipeline (R2), an async job pattern (photo parse is 3-8 seconds), Claude vision API calls, and a user review/confirmation UX. It belongs in its own phase after Phase 5 has established the AI infrastructure and Phase 3 has validated that users are actively using nutrition logging.

**Delivers:** Meal photo upload, async Claude vision parsing, structured food extraction (name + estimated grams), user review and confirmation before logging, confidence indicator UX ("Estimated — tap to adjust"), photo stored in R2 and associated with the meal log.

**Addresses (P2 feature):** Meal photo → macros.

**Avoids:**
- AI hallucinating macro numbers: photo parses food names and portions only; macros are then looked up from real food database
- Blocking UI on photo parse: async job pattern with polling (ARCHITECTURE.md section 3.3 pattern)

**Research flag:** This phase needs research into current Claude vision API capabilities, expected accuracy ranges, and the Vercel AI SDK's `generateObject()` with image inputs. Pricing per vision API call should be confirmed before building to validate the cost model.

### Phase Ordering Rationale

- **Phase 1 before everything:** Schema mistakes compound. Fixing a conflated exercises table after 3,000 rows of workout data exists is a painful migration that PITFALLS.md explicitly warns against.
- **Phases 2-4 before Phase 5 (AI):** The AI is useless and unimpressive without data. Users won't return to "validate" a weak AI; they'll churn. The product should wow users with the AI only after their data exists.
- **Phase 3 (nutrition) after Phase 2 (workout):** Nutrition has more edge cases (serving sizes, portion flexibility, barcode failures). Tackling it second means patterns from workout logging are already established.
- **Phase 6 (vision) last:** Highest technical complexity, highest API cost, and its value is only apparent after users are frustrated by manual nutrition logging. It's a friction-reducer for an established habit, not a first-impression feature.

### Research Flags

**Needs deeper research before implementation:**
- **Phase 5 (AI Coaching):** AI SDK streaming patterns, current Claude pricing, context window management specifics, and rate-limiting strategies need live-doc verification. The research was done with training data through Aug 2025; AI APIs change frequently.
- **Phase 6 (Meal Photo Vision):** Claude vision API accuracy benchmarks for food recognition, current pricing per vision call, and async job patterns in Next.js/Vercel need research. Cost model validation is critical before building.
- **Phase 3 (Nutrition):** Open Food Facts API current endpoint format, USDA FoodData Central bulk download process, and barcode scanning library compatibility (ZXing or native `BarcodeDetector` API) should be confirmed before implementation.

**Standard patterns (skip research-phase):**
- **Phase 1 (Foundation):** PostgreSQL schema design, Better Auth setup, Drizzle + Neon integration, and Vercel deployment are all well-documented with official guides.
- **Phase 2 (Workout Logging):** tRPC router patterns, cursor-based pagination, and the exercise library data model are standard and stable.
- **Phase 4 (Weight + Dashboard):** 7-day SMA calculation and Recharts line charts are simple, well-documented patterns.

---

## Top 10 Architectural Decisions That Must Be Made Before Building

These are the decisions that, if deferred to implementation, will cause rewrites or data corruption:

1. **Server Actions vs. tRPC for mutations.** Pick one primary pattern. Recommendation: Server Actions for simple single-step mutations; tRPC for queries and multi-step mutations (workout session flow). Document the boundary rule before Phase 2.

2. **Exercise catalog architecture.** Three tables (exercises catalog / workout_exercises instance / workout_sets) vs. any other shape. Must be decided and built in Phase 1. No going back once data exists.

3. **Food macro storage precision.** `NUMERIC(8,3)` for all macro values, `NUMERIC(7,2)` for `quantity_g`. Do not use `INTEGER` or `REAL`. Decided here; enforced in the Phase 1 schema.

4. **Macro denormalization at log time.** `meal_entries` stores calories/protein/carbs/fat at the moment of logging, not as a computed join from `food_items`. This must be decided before the nutrition schema is finalized.

5. **Personal records table vs. on-demand computation.** Use the materialized `personal_records` table updated post-session. Do not compute PRs by scanning `workout_sets` at query time. Designed in Phase 1, populated from Phase 2 onward.

6. **AI context budget.** Establish the 4,000-token cap for `assembleCoachingContext()` and the structured `CoachingContext` interface before any LLM code is written. This is the architecture that prevents cost blowout.

7. **Proactive insights: pre-generated vs. on-demand.** Pre-generate via nightly cron, store in `ai_insights`, read from DB on dashboard load. Never call the LLM synchronously on page render. Decided here, implemented in Phase 5.

8. **Food database strategy: local subset + external API.** Import USDA SR Legacy (~8K foods) locally into `food_items`. Use USDA FoodData Central API for branded/extended search. Use Open Food Facts for barcode lookup only. This decides both the schema and the two-tier cache strategy.

9. **Row-Level Security stance.** RLS is enabled from day one on all user-data tables, with application-layer `user_id` filters as the primary guard and RLS as defense-in-depth. Decide whether to use the `set_config('app.current_user_id', ...)` pattern or rely on application-layer enforcement only. With Drizzle (not Prisma), the session variable approach is simpler to implement.

10. **Offline workout logging strategy.** Decide before Phase 2 UI is built: log sets to local state first (IndexedDB via Dexie.js), sync on save/reconnect. If this is added later, it requires re-architecting the workout logging state management. Gym signal dropout is guaranteed; this is not optional.

---

## Open Questions for Requirements/Planning Resolution

These are unresolved during research and must be answered before or during the relevant phase:

1. **AI cost budget.** What is the acceptable per-user-per-month AI spend? This determines proactive insight generation frequency, context window target, and whether meal photo parsing is economically viable for a free tier.

2. **Pricing model.** Free tier vs. freemium vs. full paywall? Which features are gated? This determines whether the AI coaching features ship free (high acquisition, high cost) or paid (sustainable, lower initial adoption). The whole product architecture is sound either way, but the feature gating must be planned before Phase 5.

3. **Better Auth current stability.** Better Auth launched in 2024. Verify the current version, known issues, and Next.js App Router compatibility in practice before committing to it in Phase 1. The fallback is Clerk (better DX, higher long-term cost) or NextAuth v5 (if it has reached stable release by implementation time).

4. **Vercel vs. Railway for background jobs.** The nightly insight generation cron (Phase 5) and any async job queue (Phase 6 photo parsing) may exceed Vercel's 60-second function timeout. Decide before Phase 5 whether to add Railway as a companion service for long-running workers or use a Vercel Cron + pg-boss queue pattern that stays within the 60-second limit.

5. **USDA data import scope.** The full USDA FoodData Central dataset is ~800K foods (too large to self-host for v1). USDA SR Legacy is ~8K (too small for packaged goods). Foundation Foods is ~3K but very accurate. Decide on the initial import set before Phase 3.

6. **Barcode scanning library.** Browser-native `BarcodeDetector` API (progressive enhancement, no bundle size) vs. a library like `zxing-wasm` or `@zxing/browser` (broader device support). Needs device compatibility research before Phase 3.

7. **Weight logging unit handling.** Decide whether to store all weights in kg internally (and display in user's chosen unit) or store in the user's preferred unit. Storing in kg is strongly recommended — unit conversion at display time prevents the "inconsistent units" complaint that appears repeatedly in app store reviews.

8. **Meal photo confidence threshold.** At what AI confidence level do you auto-populate vs. show a review screen? This is a UX decision that must be made before Phase 6 UI design.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Next.js App Router confirmed via live docs (2026-02-24). Drizzle/Neon/Better Auth from training data through Aug 2025 — verify current versions at implementation start |
| Features | MEDIUM-HIGH | Pain points and table stakes are stable (5+ years of market data). AI feature value estimates are MEDIUM — competitive landscape may have shifted post-Aug 2025 |
| Architecture | HIGH | PostgreSQL schema patterns, RLS, cursor pagination, and aggregation-before-LLM are well-established, implementation-proven patterns. AI context architecture is MEDIUM — token economics may have shifted |
| Pitfalls | HIGH | Schema pitfalls (C1, C2, C3) are implementation-proven across many fitness apps. AI pitfalls (C4, C5) are well-documented in LLM cost management literature |

**Overall confidence:** HIGH for what to build and how to structure it. MEDIUM for current API pricing, third-party library versions, and AI capability specifics — all require live verification at implementation start.

### Gaps to Address

- **Current Better Auth version and stability:** Verify at https://www.better-auth.com before committing in Phase 1. If found unstable, fall back to Clerk for faster delivery.
- **Claude vision pricing and accuracy:** Verify current Claude 3.5 Sonnet vision pricing and structured output reliability before Phase 6 scope is finalized.
- **Open Food Facts API endpoint format:** Confirm current API structure before Phase 3 implementation — the API has evolved over time.
- **Recharts React 19 compatibility:** Check latest Recharts release notes before Phase 4 chart work begins.
- **Vercel function timeout limits:** Confirm current limits for Vercel Pro before finalizing the async job architecture in Phase 5-6.

---

## Sources

### Primary (HIGH confidence — official documentation, confirmed 2026-02-24)
- Next.js official docs (v16.1.6) — https://nextjs.org/docs — framework, routing, Server Actions, auth guide
- Next.js 15.3 release blog — https://nextjs.org/blog/next-15-3 — version confirmation
- Next.js Authentication guide — https://nextjs.org/docs/app/guides/authentication — auth provider landscape
- USDA FoodData Central — https://fdc.nal.usda.gov — food database scope and licensing
- Open Food Facts — https://world.openfoodfacts.org/data — CC BY-SA 4.0 licensing confirmed
- PostgreSQL RLS documentation — https://www.postgresql.org/docs/current/ddl-rowsecurity.html — RLS patterns

### Secondary (MEDIUM confidence — training data through Aug 2025)
- Anthropic Claude API docs — https://docs.anthropic.com — model capabilities, vision, structured output
- Vercel AI SDK docs — https://sdk.vercel.ai — streaming, useChat, provider abstraction
- Drizzle ORM docs — https://orm.drizzle.team — Neon adapter, edge compatibility
- Better Auth docs — https://www.better-auth.com — session management, Next.js integration
- Cloudflare R2 pricing — https://developers.cloudflare.com/r2 — egress model
- Recharts docs — https://recharts.org — component API
- tRPC docs — https://trpc.io/docs — router patterns

### Tertiary (MEDIUM confidence — competitive analysis from training data)
- MyFitnessPal, Hevy, Cronometer, Strong, Fitbull, Carbon Diet Coach — feature analysis from app store listings, community discussions (Reddit r/fitness, r/loseit, r/Hevy), and product announcements through mid-2025
- Hacker's Diet exponential smoothing — John Walker — weight trend methodology
- OWASP API Security Top 10 (BOLA/IDOR) — auth pitfall patterns

---

*Research completed: 2026-02-26*
*Ready for roadmap: yes*
