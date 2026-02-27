# Roadmap: FitTrack AI

## Overview

FitTrack AI is built in eight sequential phases, each delivering a coherent capability that the
next phase depends on. The first phase locks in auth, schema, and infrastructure — mistakes here
compound. Phases 2-6 build the three logging pillars (gym workouts, cardio, nutrition, weight)
and the dashboard that unifies them. Phase 7 layers in the AI coaching features that can only
be impressive once users have real logged data to reason about. Phase 8 ships the meal photo
vision feature — technically the most complex capability — after the nutrition logging UX has
been validated and the AI infrastructure from Phase 7 is in place.

## Milestone

**v1.0 — Core Product** (Phases 1-8)

## Phases

- [ ] **Phase 1: Foundation** - Auth, onboarding, complete schema, and infrastructure — nothing else can start without this
- [ ] **Phase 2: Workout Logging** - Full gym workout tracking (exercise library, sets, templates, rest timer, previous session display)
- [ ] **Phase 3: Progress Tracking** - PRs, 1RM charts, volume history, and workout frequency analytics
- [ ] **Phase 4: Cardio Sessions** - Cardio logging (run, cycle, swim, etc.) with history and pace calculation
- [ ] **Phase 5: Nutrition** - Food search (USDA + Open Food Facts), barcode scanning, meal slots, macro targets, custom foods
- [ ] **Phase 6: Weight Tracking + Dashboard** - Daily weigh-ins with trend chart, and unified today-view dashboard
- [ ] **Phase 7: AI Coaching** - Proactive insight cards, AI chat grounded in user data, weekly summaries
- [ ] **Phase 8: Meal Photo Parsing + Polish** - AI vision macro estimation from meal photos, mobile optimisation

---

## Phase Details

### Phase 1: Foundation
**Goal**: A new user can register, complete onboarding with their fitness goal, and log in to a
protected app backed by a production-ready schema with full data isolation enforced.
**Depends on**: Nothing (first phase)
**Requirements**: REQ-AUTH-001, REQ-AUTH-002, REQ-AUTH-003, REQ-AUTH-004, REQ-AUTH-005,
REQ-AUTH-006, REQ-AUTH-007, REQ-ONBOARD-001, REQ-ONBOARD-002, REQ-ONBOARD-003,
REQ-ONBOARD-004, REQ-ONBOARD-005, REQ-ONBOARD-006, REQ-ONBOARD-007, REQ-ONBOARD-008,
REQ-ONBOARD-009, REQ-NFR-001, REQ-NFR-002, REQ-NFR-003, REQ-NFR-004, REQ-NFR-008
**Success Criteria** (what must be TRUE):
  1. A new user can register with email/password, complete onboarding (goal, starting weight, target weight, activity level, units), and reach the app without touching any data belonging to another user
  2. An unauthenticated request to any app route redirects to the login page — no protected content leaks
  3. All user-data tables have Row-Level Security enabled and a `user_id` column — verified by inspection of the live database schema
  4. The full PostgreSQL schema is deployed to Neon with Drizzle migrations green: three-table workout hierarchy, macro precision types, `personal_records` table, `ai_insights` table, and performance indexes all present
  5. Vercel deployment is live with preview deploys working on PRs and database branch isolated per PR
**Plans**: 5 plans

Plans:
- [x] 01-01-PLAN.md — Project scaffold: Next.js 15, TypeScript, Tailwind CSS 4, Drizzle ORM, Better Auth, tRPC v11, shared utilities
- [ ] 01-02-PLAN.md — Full database schema: all 8 phases of tables, RLS policies, indexes, Drizzle migration to Neon
- [ ] 01-03-PLAN.md — Auth flows: register, login, logout, session persistence, middleware + server-component route protection
- [ ] 01-04-PLAN.md — Onboarding flow: 3-screen wizard, goal/body/activity capture, calorie target seed, profile settings page
- [ ] 01-05-PLAN.md — CI/CD: Vercel deployment, PR preview environments, Neon branch-per-PR via GitHub Actions

### Phase 2: Workout Logging
**Goal**: A user can log a complete gym workout — searching exercises, logging sets with weight
and reps, seeing what they lifted last time, using templates, and resting between sets — and
save it to their history.
**Depends on**: Phase 1
**Requirements**: REQ-TRAIN-001, REQ-TRAIN-002, REQ-TRAIN-003, REQ-TRAIN-004, REQ-TRAIN-005,
REQ-TRAIN-006, REQ-TRAIN-007, REQ-TRAIN-008, REQ-TRAIN-009, REQ-TRAIN-010, REQ-TRAIN-011,
REQ-TRAIN-012, REQ-TRAIN-013, REQ-TRAIN-014, REQ-TRAIN-015, REQ-TRAIN-016, REQ-TRAIN-017,
REQ-TRAIN-018, REQ-TRAIN-019, REQ-TRAIN-020
**Success Criteria** (what must be TRUE):
  1. A user can start a workout, search for a known exercise (e.g. "bench press"), log 3 sets with weight and reps, see the previous session's values inline for each set, mark sets complete, and save the session — all within 60 seconds for a known routine
  2. Bodyweight exercises (pull-ups, dips) can be logged with reps only and no weight field
  3. A rest timer starts automatically after marking a set complete, plays an audible alert at the end, and shows the user's configured default rest period
  4. A user can save any completed workout as a named template and start a future workout from that template with all exercises pre-populated
  5. The seeded exercise library contains at least 100 exercises categorised by muscle group and equipment type, and a user can create a private custom exercise that only they can see
**Plans**: TBD

Plans:
- [ ] 02-01: Exercise library — seed data (~100 exercises), search UI, categories, custom exercise creation
- [ ] 02-02: Active workout logging — start session, add exercises, log sets, bodyweight sets, mark complete, notes
- [ ] 02-03: Previous session display — inline last weight/reps per exercise during active logging
- [ ] 02-04: Rest timer — auto-start on set complete, configurable duration, audible alert
- [ ] 02-05: Workout templates — save, load, edit, delete templates
- [ ] 02-06: Workout history — paginated session list, session detail view, delete session

### Phase 3: Progress Tracking
**Goal**: A user can see their personal records, estimated 1RM progression, training volume over
time, and workout frequency — turning raw workout logs into visible evidence of progress.
**Depends on**: Phase 2
**Requirements**: REQ-PROG-001, REQ-PROG-002, REQ-PROG-003, REQ-PROG-004, REQ-PROG-005,
REQ-PROG-006, REQ-PROG-007, REQ-PROG-008
**Success Criteria** (what must be TRUE):
  1. After completing a workout where a new weight-reps combination exceeds a previous best, the new PR is automatically detected, stored, and highlighted in the session — without any manual action from the user
  2. A user can view a list of all their PRs grouped by exercise, and see a line chart of estimated 1RM (Epley formula) over time for any chosen exercise
  3. A user can view a weekly volume chart (total weight lifted) broken down by exercise or muscle group, and see workout frequency per week alongside their current training streak
  4. A user can browse their full workout history paginated by most recent, and open any past session to see the full exercise and set detail
**Plans**: TBD

Plans:
- [ ] 03-01: PR detection — post-session materialized table update, PR highlight in session UI
- [ ] 03-02: PR list view and 1RM progression chart (Epley formula, Recharts line chart)
- [ ] 03-03: Volume charts, frequency heatmap, and training streak display

### Phase 4: Cardio Sessions
**Goal**: A user can log any cardio activity (run, cycle, swim, row, walk) with duration and
distance, see calculated pace, add notes, and browse their full cardio history.
**Depends on**: Phase 2
**Requirements**: REQ-CARDIO-001, REQ-CARDIO-002, REQ-CARDIO-003, REQ-CARDIO-004,
REQ-CARDIO-005, REQ-CARDIO-006
**Success Criteria** (what must be TRUE):
  1. A user can log a cardio session by selecting an activity type, entering duration and distance, and saving — pace is automatically calculated and displayed
  2. A user can view their cardio session history, with sessions sorted most recent first, and open any past session to see its full detail including notes
**Plans**: TBD

Plans:
- [ ] 04-01: Cardio session logging — activity type, duration, distance, pace calc, notes, save
- [ ] 04-02: Cardio history view — paginated list, session detail

### Phase 5: Nutrition
**Goal**: A user can search for foods by name or barcode, log meals across breakfast/lunch/
dinner/snacks for any date, create custom foods, and see their daily calorie and macro totals
tracked against personalised targets.
**Depends on**: Phase 1
**Requirements**: REQ-NUT-001, REQ-NUT-002, REQ-NUT-003, REQ-NUT-004, REQ-NUT-005,
REQ-NUT-006, REQ-NUT-010, REQ-NUT-011, REQ-NUT-012, REQ-NUT-013, REQ-NUT-014,
REQ-NUT-015, REQ-NUT-016
**Success Criteria** (what must be TRUE):
  1. A user can type a food name (e.g. "chicken breast"), see results from the USDA food database showing calories, protein, carbs, and fat per serving, adjust the serving size, and log the food to a meal slot — all within a single flow
  2. A user can scan a product barcode with their phone camera and have the food's macros auto-populated via Open Food Facts, ready to log
  3. A user can create a private custom food entry with manually entered macros, which appears in their search results like any database food
  4. Daily calorie and macro totals for the logged day are displayed with progress bars against the user's targets derived from their onboarding data, and the user can manually override those targets
  5. Foods logged in the last 7 days appear as quick-add shortcuts so a user can re-log a common food in one tap
**Plans**: TBD

Plans:
- [ ] 05-01: USDA FoodData Central integration — local import of SR Legacy subset, FDC API for extended search, pg_trgm fuzzy search
- [ ] 05-02: Open Food Facts barcode lookup — barcode scanner UI, API integration, fallback handling
- [ ] 05-03: Meal logging UI — meal slots (Breakfast/Lunch/Dinner/Snacks), date navigation, serving size adjustment, log/delete entries
- [ ] 05-04: Custom foods, recent foods shortcuts, daily macro targets and progress bars, manual target override

### Phase 6: Weight Tracking + Dashboard
**Goal**: A user can log their daily weight, view a trend chart with rolling average and goal
line, and see their entire fitness picture — today's calories, recent workouts, weight trend,
and AI insight — unified on a single dashboard.
**Depends on**: Phases 2, 4, 5
**Requirements**: REQ-WEIGHT-001, REQ-WEIGHT-002, REQ-WEIGHT-003, REQ-WEIGHT-004,
REQ-WEIGHT-005, REQ-WEIGHT-006, REQ-WEIGHT-007, REQ-DASH-001, REQ-DASH-002,
REQ-DASH-003, REQ-DASH-004, REQ-DASH-005, REQ-DASH-006
**Success Criteria** (what must be TRUE):
  1. A user can log today's weight, edit or delete any past entry, and see a chart of raw daily weight with a 7-day rolling average trend line and their goal weight shown as a reference line
  2. A user can log body measurements (waist, hips, chest, arms, thighs) and view their measurement history and trends
  3. After login, the dashboard is the first screen a user sees, showing today's calorie total vs. target, today's weight entry (or a prompt if not yet logged), the 2-3 most recent workout sessions, progress toward their stated fitness goal, and the latest AI insight card (placeholder until Phase 7)
  4. The dashboard is fully usable on a mobile browser at gym floor screen sizes — all interactive targets are reachable with one thumb
**Plans**: TBD

Plans:
- [ ] 06-01: Weight logging — daily entry, edit/delete, body measurements
- [ ] 06-02: Weight trend chart — raw daily + 7-day SMA + goal line (Recharts)
- [ ] 06-03: Dashboard — today view unifying nutrition, weight, workouts, goal progress, AI insight placeholder

### Phase 7: AI Coaching
**Goal**: The AI coach analyses each user's real training, nutrition, and weight data and delivers
proactive insight cards, answers natural-language questions about their data, and generates a
weekly summary — all grounded in the user's actual logs, never generic advice.
**Depends on**: Phases 2, 3, 4, 5, 6
**Requirements**: REQ-AI-001, REQ-AI-002, REQ-AI-003, REQ-AI-004, REQ-AI-005, REQ-AI-006,
REQ-AI-007, REQ-AI-008, REQ-AI-009, REQ-AI-010, REQ-AI-011, REQ-NFR-005, REQ-NFR-006,
REQ-NFR-007, REQ-NFR-009
**Success Criteria** (what must be TRUE):
  1. The dashboard displays AI insight cards (plateau warning, calorie gap, protein gap, recovery flag, positive reinforcement) that reference the user's specific named exercises, dates, and weights — not generic fitness tips — and the user can dismiss a card
  2. A user can open the AI chat, ask a question like "Why am I not losing weight?", and receive a streamed response that references their actual logged data from the past 30 days, with the first tokens appearing within 3 seconds
  3. Chat history is persisted so a user can scroll back through previous conversations after closing and reopening the chat
  4. A weekly summary is auto-generated at the start of each week and available on demand, covering training volume, nutrition adherence, weight trend, and specific recommendations
  5. AI insight cards on the dashboard load instantly from a pre-generated database table — the page never blocks on an LLM API call
  6. The AI system prompt prohibits the model from generating macro numbers from memory — all food data in responses is sourced from the user's logged entries only
**Plans**: TBD

Plans:
- [ ] 07-01: Context assembly — `assembleCoachingContext(userId)` function, CoachingContext interface, 4K token cap, cache/invalidation
- [ ] 07-02: AI chat — streaming Route Handler, useChat hook, conversation history persistence, data-grounded system prompt
- [ ] 07-03: Proactive insights — nightly cron job, insight generation per user, `ai_insights` table read on dashboard, dismiss action
- [ ] 07-04: Weekly summary — generation trigger (new week + on demand), summary view, dashboard surface

### Phase 8: Meal Photo Parsing + Polish
**Goal**: A user can photograph a meal and receive an AI-estimated macro breakdown — clearly
labelled as an estimate — which they can review and adjust before logging, and the app is
fully optimised for mobile gym-floor use.
**Depends on**: Phases 5, 7
**Requirements**: REQ-NUT-007, REQ-NUT-008, REQ-NUT-009
**Success Criteria** (what must be TRUE):
  1. A user can tap a camera button on the meal logging screen, take or upload a photo, and receive an AI-estimated food breakdown (food names and portions) within 10 seconds — clearly labelled "AI estimate — tap to adjust"
  2. The user can edit any field of the AI-estimated result (food name, quantity, macros) before confirming the log — no AI-estimated value is ever silently saved without user review
  3. Macros shown after photo parsing are looked up from the real food database using the AI-identified food names — the AI does not generate calorie or macro numbers directly
**Plans**: TBD

Plans:
- [ ] 08-01: Meal photo upload pipeline — R2 storage, presigned URLs, image upload UI
- [ ] 08-02: Claude vision parsing — async job, structured food extraction, food database lookup for macros, review/confirm UI
- [ ] 08-03: Mobile polish — workout logging 60-second audit, food search latency, touch target audit, PWA manifest

---

## Progress

**Milestone: v1.0 — Core Product**

**Execution Order:** 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8
Note: Phases 3 and 4 both depend on Phase 2 and can be built sequentially in either order.
Phase 5 depends only on Phase 1 and could overlap with Phases 2-4 if needed.

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation | 2/5 | In Progress|  |
| 2. Workout Logging | 0/6 | Not started | - |
| 3. Progress Tracking | 0/3 | Not started | - |
| 4. Cardio Sessions | 0/2 | Not started | - |
| 5. Nutrition | 0/4 | Not started | - |
| 6. Weight Tracking + Dashboard | 0/3 | Not started | - |
| 7. AI Coaching | 0/4 | Not started | - |
| 8. Meal Photo Parsing + Polish | 0/3 | Not started | - |
