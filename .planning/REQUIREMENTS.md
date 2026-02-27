# FitTrack AI — Requirements

> Generated: 2026-02-26
> Source: User scoping (3-round interactive session) + PROJECT.md
> Status: Active — feeds ROADMAP.md

---

## Authentication

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-AUTH-001 | User can register with email and password | Must |
| REQ-AUTH-002 | User can log in with email and password | Must |
| REQ-AUTH-003 | User can log out | Must |
| REQ-AUTH-004 | Passwords are hashed; plain-text passwords never stored | Must |
| REQ-AUTH-005 | Authenticated session persists across browser reloads | Must |
| REQ-AUTH-006 | Unauthenticated users are redirected to login | Must |
| REQ-AUTH-007 | All user data is isolated per account (no cross-user access) | Must |

---

## Onboarding

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-ONBOARD-001 | New user completes onboarding before accessing the app | Must |
| REQ-ONBOARD-002 | User selects a goal type (lose fat / build muscle / maintain / improve performance) | Must |
| REQ-ONBOARD-003 | User can optionally add free-text detail to describe their goal | Should |
| REQ-ONBOARD-004 | User enters their current (starting) weight | Must |
| REQ-ONBOARD-005 | User enters a target weight | Must |
| REQ-ONBOARD-006 | User selects their activity level (sedentary / lightly active / moderately active / very active) | Must |
| REQ-ONBOARD-007 | User selects preferred units (kg or lbs for weight; km or miles for distance) | Must |
| REQ-ONBOARD-008 | Onboarding data is used to seed AI coaching context from day 1 | Must |
| REQ-ONBOARD-009 | User can update all onboarding settings from their profile page later | Should |

---

## Training — Gym Workouts

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-TRAIN-001 | User can start a new workout session | Must |
| REQ-TRAIN-002 | User can add exercises to a workout session from the exercise library | Must |
| REQ-TRAIN-003 | User can log sets with reps and weight for each exercise | Must |
| REQ-TRAIN-004 | User can log bodyweight sets (reps only, no weight) | Must |
| REQ-TRAIN-005 | User can mark a set as complete | Must |
| REQ-TRAIN-006 | Previous session's weight and reps are displayed inline for each exercise while logging | Must |
| REQ-TRAIN-007 | User can add notes to a workout session | Should |
| REQ-TRAIN-008 | User can finish and save a completed workout | Must |
| REQ-TRAIN-009 | User can delete a workout session | Must |

### Exercise Library

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-TRAIN-010 | App ships with a seeded library of ~100 common exercises across major muscle groups | Must |
| REQ-TRAIN-011 | Exercises are categorised by muscle group and equipment type | Should |
| REQ-TRAIN-012 | User can search the exercise library by name | Must |
| REQ-TRAIN-013 | User can create custom exercises | Must |
| REQ-TRAIN-014 | Custom exercises are private to the creating user | Must |

### Workout Templates

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-TRAIN-015 | User can save a workout as a named template (e.g. "Push Day") | Must |
| REQ-TRAIN-016 | User can start a new workout from a saved template | Must |
| REQ-TRAIN-017 | User can edit and delete templates | Should |

### Rest Timer

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-TRAIN-018 | A rest timer starts automatically after a set is marked complete | Must |
| REQ-TRAIN-019 | Default rest duration is configurable per-user | Should |
| REQ-TRAIN-020 | Timer plays an audible alert when rest period ends | Should |

---

## Training — Cardio Sessions

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-CARDIO-001 | User can log a cardio session with activity type (run, cycle, swim, row, walk, other) | Must |
| REQ-CARDIO-002 | User can enter duration for a cardio session | Must |
| REQ-CARDIO-003 | User can enter distance for a cardio session | Must |
| REQ-CARDIO-004 | Pace is automatically calculated from distance and duration | Should |
| REQ-CARDIO-005 | User can add notes to a cardio session | Should |
| REQ-CARDIO-006 | User can view cardio session history | Must |

---

## Progress Tracking

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-PROG-001 | Personal records (PRs) are automatically detected and stored when a new max weight×reps is achieved for any exercise | Must |
| REQ-PROG-002 | User can view all PRs grouped by exercise | Must |
| REQ-PROG-003 | PR achievements are highlighted in the workout log at the time they occur | Should |
| REQ-PROG-004 | Estimated 1RM is calculated per exercise using the Epley formula | Must |
| REQ-PROG-005 | User can view a chart of estimated 1RM over time for any exercise | Must |
| REQ-PROG-006 | User can view weekly training volume (total weight lifted) over time by exercise or muscle group | Must |
| REQ-PROG-007 | User can view workout frequency per week and current training streak | Must |
| REQ-PROG-008 | User can view full workout history (paginated, most recent first) | Must |

---

## Nutrition Tracking

### Food Database & Entry

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-NUT-001 | User can search for foods by name (backed by USDA FoodData Central + Open Food Facts) | Must |
| REQ-NUT-002 | Search results show food name, calories, protein, carbs, and fat per serving | Must |
| REQ-NUT-003 | User can adjust serving size and unit before logging | Must |
| REQ-NUT-004 | User can scan a barcode to identify packaged food and auto-fill macros | Must |
| REQ-NUT-005 | User can create a custom food entry with manually entered macros | Must |
| REQ-NUT-006 | Custom foods are private to the creating user | Must |
| REQ-NUT-007 | User can log food by taking a meal photo; AI estimates macros from the image | Must |
| REQ-NUT-008 | Photo-parsed macro estimates are clearly labelled as AI estimates (not verified) | Must |
| REQ-NUT-009 | User can edit AI-estimated macros before saving | Must |

### Meal Organisation

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-NUT-010 | Food entries are grouped into meal slots: Breakfast, Lunch, Dinner, Snacks | Must |
| REQ-NUT-011 | User can add food to any meal slot on any date | Must |
| REQ-NUT-012 | User can delete a food entry from a meal | Must |
| REQ-NUT-013 | Recently logged foods (last 7 days) are shown as quick-add shortcuts | Must |
| REQ-NUT-014 | Daily calorie and macro totals are displayed with progress bars vs. daily targets | Must |
| REQ-NUT-015 | Daily macro targets are derived from onboarding data (goal + activity level + weight) | Must |
| REQ-NUT-016 | User can manually override daily macro targets | Should |

---

## Weight Tracking

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-WEIGHT-001 | User can log their body weight once per day | Must |
| REQ-WEIGHT-002 | User can edit or delete a weight entry | Must |
| REQ-WEIGHT-003 | User can view a chart of raw daily weight over time | Must |
| REQ-WEIGHT-004 | Chart overlays a 7-day rolling average trend line to filter daily noise | Must |
| REQ-WEIGHT-005 | Goal weight is shown as a reference line on the chart | Must |
| REQ-WEIGHT-006 | User can log body measurements (waist, hips, chest, arms, thighs) | Should |
| REQ-WEIGHT-007 | User can view body measurement history and trends | Should |

---

## AI Coaching

### Proactive Insights

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-AI-001 | AI generates proactive insight cards based on the user's training, nutrition, and weight data | Must |
| REQ-AI-002 | Insight types include: plateau warning, calorie gap, protein gap, recovery flag, positive reinforcement | Must |
| REQ-AI-003 | Insights are contextualised to the user's stated goal | Must |
| REQ-AI-004 | Insights are refreshed on a regular schedule (e.g. nightly) | Must |
| REQ-AI-005 | User can dismiss an insight card | Should |

### Chat / Q&A

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-AI-006 | User can open a chat interface and ask questions about their data in natural language | Must |
| REQ-AI-007 | AI answers are grounded in the user's actual logs (not generic advice) | Must |
| REQ-AI-008 | AI responses stream in real time (no waiting for full response before display) | Should |
| REQ-AI-009 | Chat history is persisted per user | Should |

### Weekly Summary

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-AI-010 | AI generates a weekly summary covering: training volume, nutrition adherence, weight trend, and recommendations | Must |
| REQ-AI-011 | Weekly summary is available on demand and surfaced at the start of each new week | Must |

---

## Dashboard

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-DASH-001 | Dashboard shows today's nutrition summary: calories consumed vs target, macro breakdown | Must |
| REQ-DASH-002 | Dashboard shows today's weight log (or prompt to log if not yet entered) | Must |
| REQ-DASH-003 | Dashboard shows the 2-3 most recent workout sessions with exercise list and key stats | Must |
| REQ-DASH-004 | Dashboard shows progress toward the user's stated fitness goal | Must |
| REQ-DASH-005 | Dashboard shows the most recent AI proactive insight card | Must |
| REQ-DASH-006 | Dashboard is the default landing page after login | Must |

---

## Non-Functional Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-NFR-001 | All routes are protected — unauthenticated access redirects to login | Must |
| REQ-NFR-002 | All database queries include user_id scoping — users cannot access other users' data | Must |
| REQ-NFR-003 | Row-level security enforced at the database layer (Postgres RLS) as defence-in-depth | Must |
| REQ-NFR-004 | App is responsive and usable on mobile browsers (gym floor use case) | Must |
| REQ-NFR-005 | Workout logging flow targets ≤60 seconds for a known exercise with previous session data displayed | Should |
| REQ-NFR-006 | Food search returns results in ≤500ms for common queries | Should |
| REQ-NFR-007 | AI responses begin streaming within 3 seconds of a user query | Should |
| REQ-NFR-008 | AI coaching context is pre-aggregated before LLM call — raw log rows are never sent to the model | Must |
| REQ-NFR-009 | Food macro data comes from verified database sources only — AI must never generate macro numbers | Must |

---

## Requirement Count Summary

| Category | Count |
|----------|-------|
| Authentication | 7 |
| Onboarding | 9 |
| Training — Gym | 20 |
| Training — Cardio | 6 |
| Progress Tracking | 8 |
| Nutrition | 16 |
| Weight Tracking | 7 |
| AI Coaching | 11 |
| Dashboard | 6 |
| Non-Functional | 9 |
| **Total** | **99** |

---

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| REQ-AUTH-001 | Phase 1 — Foundation | Pending |
| REQ-AUTH-002 | Phase 1 — Foundation | Pending |
| REQ-AUTH-003 | Phase 1 — Foundation | Pending |
| REQ-AUTH-004 | Phase 1 — Foundation | Pending |
| REQ-AUTH-005 | Phase 1 — Foundation | Pending |
| REQ-AUTH-006 | Phase 1 — Foundation | Pending |
| REQ-AUTH-007 | Phase 1 — Foundation | Complete |
| REQ-ONBOARD-001 | Phase 1 — Foundation | Pending |
| REQ-ONBOARD-002 | Phase 1 — Foundation | Pending |
| REQ-ONBOARD-003 | Phase 1 — Foundation | Pending |
| REQ-ONBOARD-004 | Phase 1 — Foundation | Pending |
| REQ-ONBOARD-005 | Phase 1 — Foundation | Pending |
| REQ-ONBOARD-006 | Phase 1 — Foundation | Pending |
| REQ-ONBOARD-007 | Phase 1 — Foundation | Pending |
| REQ-ONBOARD-008 | Phase 1 — Foundation | Pending |
| REQ-ONBOARD-009 | Phase 1 — Foundation | Pending |
| REQ-NFR-001 | Phase 1 — Foundation | Pending |
| REQ-NFR-002 | Phase 1 — Foundation | Complete |
| REQ-NFR-003 | Phase 1 — Foundation | Complete |
| REQ-NFR-004 | Phase 1 — Foundation | Complete (01-01) |
| REQ-NFR-008 | Phase 1 — Foundation | Complete |
| REQ-TRAIN-001 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-002 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-003 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-004 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-005 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-006 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-007 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-008 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-009 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-010 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-011 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-012 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-013 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-014 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-015 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-016 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-017 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-018 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-019 | Phase 2 — Workout Logging | Pending |
| REQ-TRAIN-020 | Phase 2 — Workout Logging | Pending |
| REQ-PROG-001 | Phase 3 — Progress Tracking | Pending |
| REQ-PROG-002 | Phase 3 — Progress Tracking | Pending |
| REQ-PROG-003 | Phase 3 — Progress Tracking | Pending |
| REQ-PROG-004 | Phase 3 — Progress Tracking | Pending |
| REQ-PROG-005 | Phase 3 — Progress Tracking | Pending |
| REQ-PROG-006 | Phase 3 — Progress Tracking | Pending |
| REQ-PROG-007 | Phase 3 — Progress Tracking | Pending |
| REQ-PROG-008 | Phase 3 — Progress Tracking | Pending |
| REQ-CARDIO-001 | Phase 4 — Cardio Sessions | Pending |
| REQ-CARDIO-002 | Phase 4 — Cardio Sessions | Pending |
| REQ-CARDIO-003 | Phase 4 — Cardio Sessions | Pending |
| REQ-CARDIO-004 | Phase 4 — Cardio Sessions | Pending |
| REQ-CARDIO-005 | Phase 4 — Cardio Sessions | Pending |
| REQ-CARDIO-006 | Phase 4 — Cardio Sessions | Pending |
| REQ-NUT-001 | Phase 5 — Nutrition | Pending |
| REQ-NUT-002 | Phase 5 — Nutrition | Pending |
| REQ-NUT-003 | Phase 5 — Nutrition | Pending |
| REQ-NUT-004 | Phase 5 — Nutrition | Pending |
| REQ-NUT-005 | Phase 5 — Nutrition | Pending |
| REQ-NUT-006 | Phase 5 — Nutrition | Pending |
| REQ-NUT-010 | Phase 5 — Nutrition | Pending |
| REQ-NUT-011 | Phase 5 — Nutrition | Pending |
| REQ-NUT-012 | Phase 5 — Nutrition | Pending |
| REQ-NUT-013 | Phase 5 — Nutrition | Pending |
| REQ-NUT-014 | Phase 5 — Nutrition | Pending |
| REQ-NUT-015 | Phase 5 — Nutrition | Pending |
| REQ-NUT-016 | Phase 5 — Nutrition | Pending |
| REQ-WEIGHT-001 | Phase 6 — Weight Tracking + Dashboard | Pending |
| REQ-WEIGHT-002 | Phase 6 — Weight Tracking + Dashboard | Pending |
| REQ-WEIGHT-003 | Phase 6 — Weight Tracking + Dashboard | Pending |
| REQ-WEIGHT-004 | Phase 6 — Weight Tracking + Dashboard | Pending |
| REQ-WEIGHT-005 | Phase 6 — Weight Tracking + Dashboard | Pending |
| REQ-WEIGHT-006 | Phase 6 — Weight Tracking + Dashboard | Pending |
| REQ-WEIGHT-007 | Phase 6 — Weight Tracking + Dashboard | Pending |
| REQ-DASH-001 | Phase 6 — Weight Tracking + Dashboard | Pending |
| REQ-DASH-002 | Phase 6 — Weight Tracking + Dashboard | Pending |
| REQ-DASH-003 | Phase 6 — Weight Tracking + Dashboard | Pending |
| REQ-DASH-004 | Phase 6 — Weight Tracking + Dashboard | Pending |
| REQ-DASH-005 | Phase 6 — Weight Tracking + Dashboard | Pending |
| REQ-DASH-006 | Phase 6 — Weight Tracking + Dashboard | Pending |
| REQ-AI-001 | Phase 7 — AI Coaching | Pending |
| REQ-AI-002 | Phase 7 — AI Coaching | Pending |
| REQ-AI-003 | Phase 7 — AI Coaching | Pending |
| REQ-AI-004 | Phase 7 — AI Coaching | Pending |
| REQ-AI-005 | Phase 7 — AI Coaching | Pending |
| REQ-AI-006 | Phase 7 — AI Coaching | Pending |
| REQ-AI-007 | Phase 7 — AI Coaching | Pending |
| REQ-AI-008 | Phase 7 — AI Coaching | Pending |
| REQ-AI-009 | Phase 7 — AI Coaching | Pending |
| REQ-AI-010 | Phase 7 — AI Coaching | Pending |
| REQ-AI-011 | Phase 7 — AI Coaching | Pending |
| REQ-NFR-005 | Phase 7 — AI Coaching | Pending |
| REQ-NFR-006 | Phase 7 — AI Coaching | Pending |
| REQ-NFR-007 | Phase 7 — AI Coaching | Pending |
| REQ-NFR-009 | Phase 7 — AI Coaching | Pending |
| REQ-NUT-007 | Phase 8 — Meal Photo Parsing + Polish | Pending |
| REQ-NUT-008 | Phase 8 — Meal Photo Parsing + Polish | Pending |
| REQ-NUT-009 | Phase 8 — Meal Photo Parsing + Polish | Pending |
