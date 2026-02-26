# Domain Pitfalls: Fitness & Health Application Development

**Domain:** Multi-user fitness webapp (workout tracking, nutrition, weight logging, AI coaching)
**Project:** FitTrack AI
**Researched:** 2026-02-26
**Confidence:** MEDIUM-HIGH (training knowledge; web search unavailable — flag for validation)

---

## Critical Pitfalls

Mistakes that cause rewrites, data corruption, or user abandonment.

---

### Pitfall C1: Conflating Exercise Definition with Workout Instance

**What goes wrong:** The `exercises` table stores both the canonical definition of an exercise ("Barbell Back Squat") and the specific sets/reps/weight logged in a session. When users want to rename an exercise, fix a typo, or add notes, the mutation propagates across all historical sessions — corrupting workout history.

**Why it happens:** Feels simpler at the start. "One exercise table is enough."

**Consequences:**
- Renaming "Benchpress" to "Bench Press" rewrites every historical set
- Deleted exercises silently orphan all historical log entries
- Impossible to support user-customized variants of a canonical exercise (e.g., "My Sumo Deadlift" vs the canonical "Sumo Deadlift")
- PRs and volume charts break or silently undercount

**Prevention:**
```
exercises (definition)
  id, name, muscle_groups, equipment, is_custom, created_by_user_id

workout_sets (instance)
  id, workout_id, exercise_id, set_number, reps, weight_kg, rpe, notes
```
Keep `exercise_id` as a foreign key reference. Never denormalize the name into the set row. For user-customized variants, allow a `parent_exercise_id` pointer.

**Detection:** If your schema has a `sets` or `reps` column on the `exercises` table, you have this problem.

---

### Pitfall C2: Missing Row-Level Security (User A Reads User B's Data)

**What goes wrong:** API endpoints query by resource ID without verifying the requesting user owns that resource. `GET /api/workouts/1234` returns the workout regardless of who calls it.

**Why it happens:** Developers test with a single account. All queries work. Multi-user bugs are invisible until exploited.

**Consequences:**
- Complete privacy breach — health data is deeply personal and legally sensitive (HIPAA-adjacent in many jurisdictions)
- Regulatory exposure under GDPR, CCPA
- User trust is permanently destroyed when discovered

**Prevention:**
- Always filter by `user_id` in every data query: `WHERE user_id = $current_user AND id = $requested_id`
- If using Supabase/Postgres: enable Row Level Security (RLS) policies at the database layer so the DB enforces ownership independent of application code
- For every mutation (update, delete), re-fetch the record and assert `record.user_id === auth.userId` before applying the change
- Write automated tests that explicitly call endpoints as User B requesting User A's resource IDs and assert `403`

**Detection:** Audit all `SELECT` queries — any that filter only by primary key without a `user_id` clause are vulnerable.

---

### Pitfall C3: Overly Rigid Exercise Schema That Cannot Handle Variation

**What goes wrong:** The schema assumes every exercise has `reps` and `weight`. Cardio exercises (timed, distance-based), bodyweight work, isometric holds, and bands don't fit this model cleanly. Developers add nullable columns over time (`duration_seconds`, `distance_km`, `resistance_band_color`) until the table has 20+ columns that are 90% NULL.

**Why it happens:** Building for the first use case (barbell lifts) and patching later.

**Consequences:**
- Schema migrations every time a new exercise category is added
- UI must render "unknown" fields or silently hide data
- Analytics queries become unmaintainable (`COALESCE(weight_kg, resistance_level, ...)`)
- Can't add user-defined metrics (pace, power output, perceived effort)

**Prevention:**
Use an exercise type + flexible metric model:
```
exercise_types: WEIGHT_REPS | BODYWEIGHT_REPS | DURATION | DISTANCE | REPS_ONLY

workout_sets:
  id, workout_id, exercise_id, set_number, set_type (NORMAL|WARMUP|DROPSET|FAILURE)
  -- Metric columns (nullable, semantic defined by exercise_type):
  reps         INTEGER
  weight_kg    NUMERIC(8,3)
  duration_sec INTEGER
  distance_m   NUMERIC(10,2)
  rpe          NUMERIC(3,1)   -- 1-10 Rate of Perceived Exertion
  notes        TEXT
```
The `exercise_type` field tells the UI and analytics which columns are meaningful. New exercise types can be added by adding an enum value, not a column.

**Detection:** Count the NULL ratio per column in `workout_sets`. If any column is >60% NULL, the schema has category mismatch.

---

### Pitfall C4: No Context Window Management for Growing AI History

**What goes wrong:** Every AI coaching request dumps the user's entire workout history into the LLM prompt. At 6 months of training (4x/week, 5 exercises, 4 sets = ~480 workout sessions × many sets), the raw JSON exceeds 100K tokens. Requests become slow (5-15 seconds), expensive ($0.50-2.00 per query), and eventually hit model context limits.

**Why it happens:** Prototyping with a single user. Works fine with 2 weeks of data.

**Consequences:**
- Cost blowout at scale (100 users × 10 AI queries/month = $1,000-20,000/month in tokens alone)
- Response latency makes the feature feel broken
- Context window limit causes silent truncation — the AI reasons on incomplete data
- Users with longer history get worse, more expensive service

**Prevention:**
Never send raw logs. Pre-aggregate before the LLM call:
```
Instead of: All 2,000 workout set rows
Send:       - Last 4 weeks of volume by muscle group (summary table)
            - Current 1RM estimates per major lift
            - Recent PRs (last 90 days)
            - User's stated goals
            - Last 3 workout summaries (not full set data)
            Total: ~2,000 tokens max
```
Build a `build_ai_context(user_id)` function that produces a structured summary. Cache this summary and invalidate on new workout log. Use full history only for specific analytical queries ("analyze my squat progression over 6 months"), and only fetch the relevant slice.

**Detection:** Log token counts per AI request. Alert if any request exceeds 8,000 tokens.

---

### Pitfall C5: AI Hallucinating Food Macro Data

**What goes wrong:** The AI coaching feature is asked "how many calories are in a chicken breast?" or receives a food name it doesn't recognize and generates plausible-sounding macro numbers from training data rather than a real database. The numbers are wrong — sometimes by 50%+ — and the user logs incorrect data for months.

**Why it happens:** LLMs are fluent and confident. They will answer nutritional questions whether or not the answer is accurate.

**Consequences:**
- Systematic calorie miscounting destroys the value of the entire nutrition tracking feature
- Users who trust the AI numbers may not reach their goals and blame themselves
- Liability risk if users are managing medical nutrition requirements

**Prevention:**
- **Hard rule:** The AI must never generate macro numbers. Always query a real food database (USDA FoodData Central, Open Food Facts, or Nutritionix API) and pass the result to the LLM
- AI prompt should include: "You do not have access to a food database. If the user asks about food macros, tell them to use the food search feature."
- For AI meal analysis: parse food names from the AI response, then query the real database, then return verified numbers
- Show the data source on every food log entry ("Source: USDA FoodData Central")

**Detection:** If the AI can answer "how many calories in X?" without a database query being logged, you have this problem.

---

## Moderate Pitfalls

---

### Pitfall M1: Logging Friction That Kills Habits

**What goes wrong:** The workout logging flow requires: selecting a workout template, confirming the template, entering exercise name, selecting muscle group, adding sets one at a time, entering weight and reps per set, then saving. Each session takes 3-5 minutes of UI interaction. Users stop logging after 2-3 weeks.

**Why it happens:** Developers build for completeness, not speed. Every field seems useful.

**Prevention:**
- The "last used" defaults must be pre-populated. When a user opens the squat exercise, weight and reps should default to their last session values
- Recent exercises must appear first (no scrolling through an alphabetical list of 300 exercises)
- Quick-add flow: tap exercise → tap "+" to add a set with last weight/reps → done. Fewer than 3 taps per set
- Allow logging a workout in under 60 seconds for a known routine
- Defer non-essential fields (notes, RPE, rest timer) to secondary interaction — not required to save

**Lesson from Hevy:** The app's core value proposition is that logging takes no longer than a paper notebook. Every second of friction is a reason to abandon.

---

### Pitfall M2: Missing Offline Support

**What goes wrong:** The gym has poor or no cell signal. The app requires network for every action. Users cannot log sets. They fall back to notes apps and never return.

**Why it happens:** Offline-first architecture is harder to build. Developers assume "users will have signal."

**Prevention:**
- Log workout sets to local state immediately; sync to server in background
- Use a client-side store (IndexedDB via Dexie.js, or localStorage for simple state) as the source of truth during a workout session
- Sync on reconnect with conflict resolution (last-write-wins is usually sufficient for workout logs — users don't edit from two devices simultaneously mid-workout)
- Mark records with sync status; show "syncing..." indicator, not error states

**Minimum viable offline:** Even if full offline is deferred, the active workout session must survive a network dropout without data loss.

---

### Pitfall M3: Not Separating Nutrition Data Precision (Macro Rounding Errors)

**What goes wrong:** Macros are stored as `INTEGER` (grams rounded to whole numbers). A food item with 4.7g protein becomes 5g. After logging 6 foods, the cumulative rounding error is 3-8g off across macros. At scale, a user targeting 150g protein may be consistently eating 143-157g and wondering why their plan isn't working.

**Why it happens:** "Grams are integers, right?" No — portions are fractional.

**Prevention:**
- Store macros as `NUMERIC(8,3)` or `DECIMAL(8,3)` — 3 decimal places
- Store serving quantities as `NUMERIC(8,3)` (0.5 cups, 1.333 servings)
- Only round for display, never for storage
- When displaying: show 1 decimal place for macros, 0 decimals for calories (1 calorie precision is sufficient)

**Detection:** Run `SELECT AVG(protein_g - FLOOR(protein_g)) FROM food_log_entries` — if average fractional value is 0, you're rounding on insert.

---

### Pitfall M4: Relying Solely on User-Submitted Food Data

**What goes wrong:** The food database is seeded entirely from user submissions. Users submit wildly inconsistent entries: "Chicken breast" with 45g protein per 100g (correct) alongside "Chicken breast" with 12g protein (someone confused grams with ounces), and "Chicken Breast Cooked" with 500 calories per serving (serving size undefined). Users can't tell which entry to trust.

**Why it happens:** User-submitted data scales without cost. Moderation is expensive.

**Prevention:**
- Establish a verified data tier: USDA FoodData Central data is authoritative and free — import it as the foundation (~500K items)
- Mark entries by source: USDA (verified), Branded (from manufacturer barcode scan), User-submitted (unverified)
- User-submitted entries default to "personal" (visible only to creator) until reviewed
- For user-submitted entries shown publicly: display the source label and allow flagging
- Rate user submission quality over time — frequent flagged submitters get lower trust scores

**Lesson from MyFitnessPal:** Their user-submitted database has millions of entries, many wrong. Cronometer chose the opposite — a smaller but highly curated database. Cronometer users report significantly higher satisfaction with data accuracy.

---

### Pitfall M5: No Portion Size Flexibility

**What goes wrong:** Foods are logged in grams only, or only in the serving size defined by the submitter. A recipe calls for "1 cup of oats" but the database only has "100g of oats." The user has to manually convert. This friction causes users to approximate or skip logging entirely.

**Why it happens:** Building the minimum viable unit model first and not revisiting.

**Prevention:**
- Each food item should support multiple serving units: grams, oz, mL, fl oz, and custom servings ("1 cup", "1 slice", "1 medium banana")
- Store conversion factors: `1 cup oats = 81g`
- At logging time, let users pick their unit and enter quantity — convert to grams on save
- For common foods, pre-populate USDA standard portions

**Schema approach:**
```
food_serving_units:
  food_id, unit_name, grams_per_unit
  -- e.g.: (oats_id, "cup", 81), (oats_id, "oz", 28.35)
```

---

### Pitfall M6: Not Computing PRs Incrementally

**What goes wrong:** The "Personal Records" page runs a query that scans all workout sets for the user and finds the max weight per exercise. With 2 years of data, this is 50,000+ row scans per page load. At 1,000 users, this is 50M row scans per minute if the page is popular.

**Why it happens:** `SELECT MAX(weight_kg) FROM workout_sets WHERE exercise_id = ? AND user_id = ?` is obvious and correct. It's just slow at scale.

**Prevention:**
- Maintain a `personal_records` table: `(user_id, exercise_id, pr_type, value, achieved_at, workout_set_id)`
- After each workout set insert, check if the new value exceeds the stored PR — update if so (single row compare, not full scan)
- Index: `(user_id, exercise_id)` on the PR table for fast lookup
- Backfill this table on deploy with a one-time migration

**PR types to track:** Max weight (any rep count), estimated 1RM (Epley formula: `weight × (1 + reps/30)`), max reps at a given weight, max volume in a single set.

---

### Pitfall M7: Weight Trend Not Smoothed

**What goes wrong:** The weight chart shows raw daily weigh-ins. A user weighs 185.2 lbs Monday, eats salty food, weighs 187.4 lbs Tuesday (water retention), then 184.8 lbs Wednesday. The chart looks like noise. The user sees +2.2 lbs in one day and panic-messages support or loses motivation. The actual trend (slow loss) is invisible.

**Why it happens:** Raw data is honest. Developers don't realize daily weight variance is physiologically normal and not the signal users need.

**Prevention:**
- Display a 7-day rolling average alongside (or instead of) raw data points
- Plot both: raw as light dots, trend as bold line
- The Y-axis range should auto-scale to ±5 lbs of the trend, not the raw extremes
- Add contextual note on first use: "Daily fluctuations of 1-3 lbs are normal. Your trend line shows real progress."

**Formula:** `trend[day] = average(weight[day-3] .. weight[day+3])` (centered 7-day window) or exponentially weighted moving average (EWMA) for real-time calculation.

---

### Pitfall M8: Missing Indexes That Kill Performance at Scale

**What goes wrong:** The app works fine in development and early production. As users accumulate data, common queries slow to seconds. Workout history load goes from 20ms to 4 seconds.

**Why it happens:** Developers don't add indexes because queries are fast on small datasets. Load testing is skipped.

**Prevention — mandatory indexes for fitness apps:**
```sql
-- Workout queries (most frequent read path)
CREATE INDEX idx_workouts_user_date ON workouts(user_id, started_at DESC);

-- Set queries (second most frequent)
CREATE INDEX idx_sets_workout ON workout_sets(workout_id);
CREATE INDEX idx_sets_user_exercise ON workout_sets(user_id, exercise_id);

-- Food log queries
CREATE INDEX idx_food_log_user_date ON food_log_entries(user_id, logged_date DESC);

-- Exercise search
CREATE INDEX idx_exercises_name ON exercises USING gin(to_tsvector('english', name));

-- Weight log
CREATE INDEX idx_weight_log_user_date ON weight_logs(user_id, logged_at DESC);

-- PR lookups
CREATE INDEX idx_prs_user_exercise ON personal_records(user_id, exercise_id);
```

Add `EXPLAIN ANALYZE` to every query in development. Any query with `Seq Scan` on a table with >10K expected rows needs an index.

---

### Pitfall M9: Sending Full Raw Logs to LLM

**What goes wrong:** The AI coaching endpoint serializes the user's full history to JSON and sends it in a system prompt. Beyond the token cost issue (see C4), the LLM receives redundant, noisy data (warmup sets, failed sets, duplicate entries from sync bugs) and produces lower-quality advice than if given clean summaries.

**Why it happens:** "More data = better AI" is intuitive but wrong for LLMs with noise-heavy data.

**Prevention:**
- Pre-process data before the LLM call:
  - Filter out warmup sets (RPE < 6, weight < 60% of working weight)
  - Aggregate to weekly totals by muscle group
  - Extract trends (is volume increasing, decreasing, flat over last 4 weeks?)
  - Compute key ratios (push/pull balance, squat/hinge ratio)
- Send structured summaries, not raw rows
- Use a pipeline: `raw data → aggregation layer → structured context → LLM prompt`

---

### Pitfall M10: Session Management with Long-Lived Tokens

**What goes wrong:** JWTs are issued with 30-day or 1-year expiry. A user's token is stolen (XSS, device theft). The attacker has access to health data for up to a year with no revocation mechanism.

**Why it happens:** Refresh token flows are more complex to implement. Long-lived tokens "just work."

**Prevention:**
- Access tokens: 15-minute expiry
- Refresh tokens: 7-30 days, stored in httpOnly cookies (not localStorage)
- Refresh token rotation: each use issues a new refresh token and invalidates the old one
- Store refresh token hashes in DB to enable server-side revocation
- On sensitive actions (data export, account deletion), require re-authentication regardless of token age

---

## Minor Pitfalls

---

### Pitfall m1: Barcode Scan as an Afterthought

**What goes wrong:** The food logging flow requires typing food names. For packaged food, this is slow and error-prone. Users who eat packaged food regularly (which is most users) find the app tedious and stop using the nutrition features.

**Prevention:** Integrate barcode scanning from day one for the nutrition MVP. Open Food Facts has a free barcode API. The UX flow must be: open camera → scan → confirm serving size → log. Under 10 seconds. Treat this as table stakes, not a nice-to-have.

---

### Pitfall m2: Not Caching Food Search Results

**What goes wrong:** Every keystroke in the food search fires an API call to USDA FoodData Central or Nutritionix. The app hits rate limits during peak hours. Users see search failures. Developer gets an unexpected API bill.

**Prevention:**
- Cache food search results in Redis (or a simple in-memory cache) with a 24-hour TTL
- Cache individual food items by ID indefinitely (food macros don't change)
- Debounce search input: wait 300ms after last keystroke before firing
- Pre-warm cache for the top 500 most-logged foods at deploy time

---

### Pitfall m3: Building Social Before Core Tracking Works

**What goes wrong:** The team builds workout sharing, friend following, and activity feeds. These features are complex (fan-out writes, notification systems, privacy controls). Core logging has bugs. Users encounter broken logging while trying to share their workout. Trust is lost.

**Prevention:**
- Define a strict MVP gate: social features are not started until core logging (workout + nutrition + weight) has been used by 50+ real users for 4+ weeks with no data-integrity issues
- Treat social as Phase 3+, not Phase 1
- The order must be: logging works → analysis works → sharing works

---

### Pitfall m4: Building a Perfect Food Database Before Any Logging Exists

**What goes wrong:** The team spends 2 months importing, deduplicating, and normalizing food databases before writing any UI. When the logging UI ships, requirements have changed. The schema needs to change, requiring a full reimport. Time wasted.

**Prevention:**
- Import a small but complete authoritative dataset first (USDA SR Legacy: ~8,000 foods, covers 90% of common ingredients)
- Build logging UI against this dataset
- Expand to full USDA FoodData Central (~600K items) and barcode databases after logging works end-to-end
- Never block UI development on database completeness

---

### Pitfall m5: Volume Calculations That Don't Account for Deload Weeks

**What goes wrong:** The AI coaching system sees a week where the user intentionally halved their volume (a deload week) and flags it as "declining performance" or "inconsistency." It recommends increasing intensity. This is the opposite of correct advice — deload weeks are recovery, not failure.

**Prevention:**
- Allow users to tag a week as "deload" or "vacation" when logging
- The AI context builder excludes tagged weeks from trend analysis
- Volume trend calculations use a rolling baseline that smooths out planned low-volume weeks
- When volume drops >40% week-over-week, the AI asks "Was this a deload week?" before drawing conclusions

---

### Pitfall m6: Generic AI Advice That Ignores User Data

**What goes wrong:** The AI coaching system responds to "How should I train this week?" with generic advice: "Focus on compound lifts, ensure adequate protein, get 7-9 hours of sleep." This advice is identical for every user. Users quickly realize the AI isn't using their data and stop trusting it.

**Why it happens:** LLM is given the user's data but the prompt doesn't instruct it to reference specific numbers. Or the context is too large for the model to process effectively.

**Prevention:**
- The AI prompt must explicitly instruct: "Reference the user's actual data. Name specific exercises, weights, and dates. Do not give advice that could apply to any user."
- Include a structured data block in every coaching prompt:
  ```
  User context:
  - Goal: Lose 15 lbs, currently down 4 lbs over 8 weeks
  - Main lifts this week: Squat 225 lbs x5, Bench 165 lbs x5, Deadlift 315 lbs x3
  - Protein avg last 7 days: 142g (goal: 180g)
  - Last 3 workouts: Mon chest/tris, Wed legs, Fri pull
  ```
- Test AI responses by checking: does the response contain at least 2 specific numbers from the user's data? If not, the prompt needs improvement.

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| Database schema design | C1 (conflating definition/instance) | Design both tables before writing any code |
| Auth implementation | C2 (missing RLS) | Enable database-level RLS from day one; add ownership tests |
| Workout logging UI | M1 (friction) | User-test the logging flow with a stopwatch; target <60s for known routine |
| Exercise type support | C3 (rigid schema) | Add `exercise_type` enum and nullable metric columns before first user |
| Nutrition MVP | M4 (user-submitted data), m4 (food DB before UI) | Start with USDA SR Legacy; build UI first |
| Barcode scanning | m1 (afterthought) | Integrate in nutrition MVP, not v2 |
| AI coaching v1 | C4 (context blowout), C5 (hallucinated macros) | Build aggregation layer before any LLM calls |
| PR calculations | M6 (full scan) | Implement incremental PR table before first user |
| Weight chart | M7 (smoothing) | 7-day rolling average on day one |
| Social features | m3 (premature) | Block on 4+ weeks of stable core usage |
| API integrations | m2 (rate limits) | Implement Redis caching layer in nutrition sprint |
| Scale/performance | M8 (missing indexes) | Run EXPLAIN ANALYZE on every query pattern in staging |

---

## What Successful Fitness Apps Got Right

### Hevy (workout tracking)

- **One-tap set logging:** Tap the "+" button on any exercise. Previous weight/reps are pre-filled. The user changes only what's different. This is the right UX model.
- **Offline-first:** Workouts save locally and sync. Users never lose data mid-session.
- **Exercise library with smart search:** Fuzzy search, recent exercises pinned at top, muscle group filtering. Not alphabetical-only.
- **Template system:** Users define their routine once, then log against templates. Each session pre-populates from the previous session of the same template.
- **Lesson:** Hevy succeeded by making logging faster than a notepad. Every UX decision was made against this constraint.

### Strong (workout tracking)

- **Rest timer integration:** After completing a set, the rest timer starts automatically. This removes cognitive load ("wait, when did I start resting?") and keeps the UI as the source of truth during a workout.
- **Plate calculator:** Automatically shows which plates to load for a given target weight. Removes mental math from the gym floor.
- **Progressive overload nudges:** Suggests slight weight increases based on history without requiring the user to remember their last session.
- **Lesson:** Strong solved problems users have *during* the workout, not just before and after. Think about the gym-floor UX, not just the data review UX.

### MyFitnessPal (nutrition tracking)

- **Database scale:** 14M+ food items. For branded packaged food in the US, almost everything is there. This creates a strong network effect.
- **Macro goal dashboard:** The daily summary (calories/protein/carbs/fat remaining) is the core feature users return to every day. It's a simple number. Don't hide it.
- **Barcode scan as primary entry:** For packaged food, barcode scan is front-and-center, not buried in a menu.
- **Lesson (negative):** MyFitnessPal's user-submitted database is full of errors. Cronometer beats it on data accuracy by prioritizing quality over quantity. For a new app, start with USDA and curate rather than open submissions.

### Cronometer (nutrition tracking)

- **Data accuracy above all:** Every entry is sourced from USDA FoodData Central, NCCDB, or manufacturer data. Users who care about micronutrients trust Cronometer more than any competitor.
- **Micronutrient tracking:** Not just macros. Vitamins, minerals, amino acids. For health-focused users this is a major differentiator.
- **Golden foods:** Curated, verified entries that users can trust. Clearly labeled.
- **Lesson:** Accuracy beats volume. A small verified database outperforms a large noisy one for user trust and retention. FitTrack AI should start verified and expand carefully.

### Apple Fitness+ / Garmin Connect (trend analysis)

- **Trend smoothing:** Both smooth biometric data before displaying trends. Raw HRV, weight, and resting heart rate charts are smoothed with moving averages.
- **Context on anomalies:** When a metric spikes, both apps add contextual notes rather than alarming users. "Higher than usual resting heart rate — could be from yesterday's intense workout."
- **Lesson:** Users are not data scientists. Present trends, not noise. Add context to outliers.

---

## Summary: The Three Rules

If you do nothing else from this document, follow these three rules:

**Rule 1 — Separate definition from instance.**
`exercises` table is canonical definitions. `workout_sets` table is logged instances. Never mix them.

**Rule 2 — Enforce ownership at the database layer.**
Row-Level Security in Postgres/Supabase is non-negotiable. Application-layer ownership checks are insufficient — they get bypassed.

**Rule 3 — Aggregate before the AI.**
Never send raw rows to the LLM. Build a `build_ai_context(user_id)` function that produces a structured summary under 4,000 tokens. Cache it. This is the difference between a useful AI feature and a $10,000/month token bill.

---

## Sources and Confidence Notes

| Area | Confidence | Basis |
|------|------------|-------|
| Data model pitfalls | HIGH | Standard database design patterns; schema mistakes are well-documented in fitness app post-mortems |
| RLS / auth pitfalls | HIGH | Supabase documentation; OWASP API Security Top 10 (BOLA/IDOR) |
| AI token management | HIGH | LLM provider pricing documentation; context window limitations are published specifications |
| Hevy app design | MEDIUM | Public feature descriptions, App Store listings, community discussions |
| Strong app design | MEDIUM | Public feature descriptions, App Store listings |
| MyFitnessPal pitfalls | MEDIUM | Widely documented in nutrition app comparisons; user forum complaints |
| Cronometer approach | MEDIUM | Published company blog posts on data sourcing; user comparisons |
| Performance / indexing | HIGH | Standard PostgreSQL documentation; well-established query optimization patterns |

**Validation recommended:** Web search (when available) for fitness app developer post-mortems on Reddit r/selfhosted, r/fitness, Hacker News "Show HN" threads for fitness apps, and the Hevy/Strong product blogs.
