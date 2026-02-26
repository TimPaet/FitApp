# Architecture Patterns: FitTrack AI

**Domain:** Multi-user fitness tracking webapp with AI coaching
**Researched:** 2026-02-26
**Overall confidence:** HIGH (patterns are well-established; specific library versions flagged where uncertain)
**Note:** WebSearch unavailable; findings based on training data (cutoff Aug 2025). Confidence levels assigned per section.

---

## Recommended Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser (Next.js)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │  Workout Log │  │ Nutrition UI │  │ AI Coach Chat UI  │  │
│  └──────┬───────┘  └──────┬───────┘  └────────┬──────────┘  │
└─────────┼─────────────────┼───────────────────┼─────────────┘
          │                 │                   │
          ▼                 ▼                   ▼
┌─────────────────────────────────────────────────────────────┐
│                 Next.js API Layer (tRPC)                      │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌──────────┐  │
│  │  workout   │ │ nutrition  │ │   body     │ │   ai     │  │
│  │  router    │ │  router    │ │  weight    │ │  router  │  │
│  │            │ │            │ │  router    │ │          │  │
│  └─────┬──────┘ └─────┬──────┘ └─────┬──────┘ └────┬─────┘  │
└────────┼──────────────┼──────────────┼──────────────┼────────┘
         │              │              │              │
         ▼              ▼              ▼              ▼
┌──────────────────────────────────────────────────────────┐
│              PostgreSQL (Prisma ORM)                      │
│  users | workouts | exercises | sets | food_entries |    │
│  meals | body_weight | personal_records | goals |        │
│  ai_conversations | food_items                           │
└──────────────────────────────────────────────────────────┘
         │                                    │
         ▼                                    ▼
┌─────────────────┐                ┌──────────────────────┐
│  External LLM   │                │  Food DB API         │
│  (Claude API    │                │  (Open Food Facts /  │
│   or OpenAI)    │                │   FatSecret)         │
└─────────────────┘                └──────────────────────┘
```

---

## 1. Data Model Design

**Confidence: HIGH** — These patterns are standard in fitness domain apps.

### 1.1 Core Principles

- Every table has a `user_id` foreign key. Row-Level Security (RLS) in PostgreSQL enforces isolation at the database level.
- Use UUIDs as primary keys — portable, no enumeration attacks.
- Soft timestamps: always store `created_at`, `updated_at` for all log tables.
- Separate the **definition** of an exercise from a **log entry** of performing it.

### 1.2 User and Goals

```sql
-- Users table (auth-owned, extended via profile)
CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email       TEXT UNIQUE NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- User profile: onboarding data, AI context
CREATE TABLE user_profiles (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  display_name      TEXT,
  date_of_birth     DATE,
  biological_sex    TEXT,                -- used for TDEE calcs
  height_cm         NUMERIC(5,1),
  activity_level    TEXT,                -- 'sedentary'|'lightly_active'|'active'|'very_active'
  -- Goal fields (free-form + structured)
  primary_goal      TEXT NOT NULL,       -- 'lose_fat'|'build_muscle'|'maintain'|'improve_performance'
  goal_description  TEXT,               -- user's own words, fed verbatim to AI
  target_weight_kg  NUMERIC(5,1),
  target_date       DATE,
  -- AI coaching prefs
  coaching_style    TEXT DEFAULT 'balanced', -- 'encouraging'|'direct'|'analytical'
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);
```

**Design note:** Store `goal_description` as free text in addition to the structured `primary_goal` enum. The AI receives both — the structured field enables programmatic filtering ("is this user cutting?"), while the free text preserves nuance that enums destroy.

### 1.3 Exercise Library + Gym Workout Logging

The key insight: separate the **exercise catalog** (shared/global) from **workout sessions** (per-user) from **sets** (per-exercise within a session).

```sql
-- Global exercise catalog (shared across all users)
CREATE TABLE exercises (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  slug          TEXT UNIQUE NOT NULL,           -- 'barbell-bench-press'
  category      TEXT NOT NULL,                 -- 'strength'|'cardio'|'bodyweight'
  muscle_groups TEXT[],                        -- ['chest','triceps','shoulders']
  equipment     TEXT,                          -- 'barbell'|'dumbbell'|'machine'|'bodyweight'
  is_custom     BOOLEAN DEFAULT FALSE,
  created_by    UUID REFERENCES users(id),     -- NULL = system exercise
  instructions  TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- A workout session (one trip to the gym, one run, etc.)
CREATE TABLE workout_sessions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type          TEXT NOT NULL,                 -- 'strength'|'cardio'|'mixed'
  name          TEXT,                          -- 'Push Day', 'Morning Run', etc.
  started_at    TIMESTAMPTZ NOT NULL,
  ended_at      TIMESTAMPTZ,
  notes         TEXT,
  perceived_rpe SMALLINT CHECK (perceived_rpe BETWEEN 1 AND 10),
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Each exercise performed within a session (one row per exercise)
CREATE TABLE workout_exercises (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_session_id  UUID NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
  exercise_id         UUID NOT NULL REFERENCES exercises(id),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_in_session    SMALLINT NOT NULL,       -- display ordering
  notes               TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- Individual sets within a workout exercise
CREATE TABLE workout_sets (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_exercise_id   UUID NOT NULL REFERENCES workout_exercises(id) ON DELETE CASCADE,
  user_id               UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  set_number            SMALLINT NOT NULL,
  set_type              TEXT DEFAULT 'working', -- 'warmup'|'working'|'dropset'|'failure'
  -- Strength fields
  weight_kg             NUMERIC(6,2),
  reps                  SMALLINT,
  rpe                   NUMERIC(3,1),          -- set-level RPE (optional)
  -- Cardio fields (for mixed sessions or cardio-within-strength)
  duration_seconds      INTEGER,
  distance_meters       NUMERIC(8,1),
  -- Bodyweight
  bodyweight_at_time_kg NUMERIC(5,1),          -- for bodyweight exercises
  is_completed          BOOLEAN DEFAULT TRUE,
  created_at            TIMESTAMPTZ DEFAULT NOW()
);
```

**Design note on `user_id` denormalization:** `user_id` is stored redundantly on `workout_exercises` and `workout_sets`. This enables direct RLS policies and index-efficient queries without requiring joins back to `workout_sessions` to enforce ownership.

### 1.4 Cardio Session Logging

Cardio uses the same `workout_sessions` table (with `type = 'cardio'`) but gets its own detail table for richer data.

```sql
-- Rich cardio data (replaces sets for pure cardio sessions)
CREATE TABLE cardio_sessions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_session_id  UUID UNIQUE NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_type       TEXT NOT NULL,           -- 'running'|'cycling'|'rowing'|'swimming'|'walking'
  duration_seconds    INTEGER NOT NULL,
  distance_meters     NUMERIC(8,1),
  avg_heart_rate_bpm  SMALLINT,
  max_heart_rate_bpm  SMALLINT,
  calories_burned     SMALLINT,               -- user-reported or calculated
  pace_per_km_seconds INTEGER,               -- computed: duration / (distance/1000)
  elevation_gain_m    NUMERIC(6,1),
  notes               TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);
```

**Why a separate table:** Cardio has completely different metrics from strength sets. Forcing them into `workout_sets` (nullable columns everywhere) creates a sparse, confusing schema. A separate table with its own columns is cleaner and easier to query.

### 1.5 Nutrition Logging

Three-level hierarchy: `food_items` (the ingredient/product) → `meal_entries` (one food in one meal) → `daily_nutrition_logs` (the day's summary).

```sql
-- Food item catalog (from external API + custom user entries)
CREATE TABLE food_items (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source          TEXT NOT NULL,               -- 'open_food_facts'|'usda'|'fatsecret'|'custom'
  external_id     TEXT,                        -- external DB's ID (for cache invalidation)
  name            TEXT NOT NULL,
  brand           TEXT,
  -- Per 100g values (normalize everything to 100g)
  calories_per_100g     NUMERIC(6,1) NOT NULL,
  protein_per_100g      NUMERIC(5,2) NOT NULL,
  carbs_per_100g        NUMERIC(5,2) NOT NULL,
  fat_per_100g          NUMERIC(5,2) NOT NULL,
  fiber_per_100g        NUMERIC(5,2),
  sodium_per_100g_mg    NUMERIC(7,1),
  -- Cache metadata
  last_fetched_at TIMESTAMPTZ,
  created_by      UUID REFERENCES users(id),  -- NULL = system/API item
  is_verified     BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(source, external_id)
);

-- A meal (breakfast, lunch, dinner, snack, or custom)
CREATE TABLE meals (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  logged_date     DATE NOT NULL,
  meal_type       TEXT NOT NULL,               -- 'breakfast'|'lunch'|'dinner'|'snack'|'custom'
  meal_name       TEXT,                        -- for custom meal names
  logged_at       TIMESTAMPTZ DEFAULT NOW(),
  -- Photo parsing metadata
  source          TEXT DEFAULT 'manual',       -- 'manual'|'photo_ai'
  photo_url       TEXT,
  ai_confidence   NUMERIC(3,2),               -- 0.0–1.0, null if manual
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Individual food items within a meal
CREATE TABLE meal_entries (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_id         UUID NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  food_item_id    UUID NOT NULL REFERENCES food_items(id),
  quantity_g      NUMERIC(7,2) NOT NULL,      -- always store in grams
  -- Denormalized macros at time of logging (food items can change)
  calories        NUMERIC(6,1) NOT NULL,
  protein_g       NUMERIC(5,2) NOT NULL,
  carbs_g         NUMERIC(5,2) NOT NULL,
  fat_g           NUMERIC(5,2) NOT NULL,
  fiber_g         NUMERIC(5,2),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
```

**Critical design decision — denormalize macros into `meal_entries`:** When food item data in the catalog is updated (from external API re-fetch), historical logs must not change. Storing macros at the time of logging ensures log integrity.

**Normalize food items to per-100g:** Regardless of serving size, always store per-100g values and the actual `quantity_g` consumed. This makes math unambiguous: `calories = (quantity_g / 100) * calories_per_100g`.

### 1.6 Body Weight Tracking

```sql
CREATE TABLE body_weight_entries (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  logged_date DATE NOT NULL,
  weight_kg   NUMERIC(5,2) NOT NULL,
  time_of_day TEXT DEFAULT 'morning',         -- 'morning'|'evening'|'other'
  notes       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, logged_date, time_of_day)   -- one weigh-in per slot per day
);
```

**Moving average:** Do not compute this in the database as a stored column. Compute a 7-day rolling average in the application layer when rendering trend charts. This avoids stale computed values.

### 1.7 Personal Records (PRs) — Stored vs Computed

**Recommendation: Store PRs in a dedicated table, updated via trigger or application logic. Do NOT compute on the fly at query time.**

**Rationale:** "What is the user's max bench press?" requires scanning all sets for that exercise. With 2 years of data, this becomes expensive when done for every dashboard render. A materialized `personal_records` table is the correct approach.

```sql
CREATE TABLE personal_records (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id   UUID NOT NULL REFERENCES exercises(id),
  record_type   TEXT NOT NULL,               -- 'max_weight'|'max_reps'|'max_volume'|'max_1rm'
  value         NUMERIC(8,2) NOT NULL,
  achieved_at   TIMESTAMPTZ NOT NULL,        -- date of the workout session
  set_id        UUID REFERENCES workout_sets(id), -- the specific set
  -- 1RM fields
  estimated_1rm NUMERIC(6,2),               -- Epley formula: weight * (1 + reps/30)
  UNIQUE(user_id, exercise_id, record_type)  -- one record per type per exercise per user
);
```

**Update strategy:** Update PRs in the application layer when a workout session is saved (not via database trigger). Triggers are harder to debug and test. In the `completeWorkout` tRPC procedure, after inserting sets, run a PR check loop:

```typescript
// Pseudocode in tRPC router
async function checkAndUpdatePRs(userId: string, sets: WorkoutSet[]) {
  for (const set of sets.filter(s => s.weight_kg && s.reps)) {
    const estimated1rm = set.weight_kg! * (1 + set.reps! / 30);
    const existingPR = await db.personal_records.findFirst({
      where: { user_id: userId, exercise_id: set.exercise_id, record_type: 'max_1rm' }
    });
    if (!existingPR || estimated1rm > existingPR.value) {
      await db.personal_records.upsert({
        where: { user_id_exercise_id_record_type: { user_id: userId, exercise_id: set.exercise_id, record_type: 'max_1rm' } },
        update: { value: estimated1rm, achieved_at: new Date(), set_id: set.id },
        create: { user_id: userId, exercise_id: set.exercise_id, record_type: 'max_1rm', value: estimated1rm, achieved_at: new Date(), set_id: set.id }
      });
    }
  }
}
```

### 1.8 AI Coaching Context Model

```sql
-- Persisted AI conversations (for history + context window management)
CREATE TABLE ai_conversations (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT,                          -- auto-generated or user-named
  started_at    TIMESTAMPTZ DEFAULT NOW(),
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  context_type  TEXT DEFAULT 'general',        -- 'general'|'workout_review'|'nutrition_review'
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE ai_messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role            TEXT NOT NULL,               -- 'user'|'assistant'
  content         TEXT NOT NULL,
  token_count     INTEGER,                    -- track for context budget
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- AI-generated insights (proactive coaching)
CREATE TABLE ai_insights (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  insight_type  TEXT NOT NULL,               -- 'plateau_warning'|'calorie_gap'|'recovery_flag'|'pr_celebration'
  content       TEXT NOT NULL,               -- the insight text
  data_window   JSONB,                       -- what data triggered it
  is_read       BOOLEAN DEFAULT FALSE,
  is_dismissed  BOOLEAN DEFAULT FALSE,
  generated_at  TIMESTAMPTZ DEFAULT NOW(),
  expires_at    TIMESTAMPTZ                  -- auto-expire stale insights
);
```

---

## 2. API Design Patterns

**Confidence: HIGH** — tRPC + Next.js is the dominant pattern for this stack as of 2025.

### 2.1 REST vs tRPC vs GraphQL — Recommendation: tRPC

| Criterion | REST | tRPC | GraphQL |
|-----------|------|------|---------|
| Type safety (TS) | Manual typing | End-to-end auto | Codegen required |
| Setup complexity | Low | Low | High |
| Ideal client | Any client | Same-repo TS client | Multiple clients |
| Flexibility | High | Medium | Very high |
| Overfetching | Yes | Partial | No |
| Learning curve | Low | Low | High |
| Next.js fit | Good | Excellent | Good |

**Use tRPC.** For a Next.js monorepo with TypeScript throughout, tRPC provides end-to-end type safety with almost no ceremony. The client and server share types automatically — no OpenAPI generation, no codegen scripts. REST is fine but loses type safety at the boundary. GraphQL is over-engineered for this scope and adds schema management complexity without payoff (no mobile app needing flexible queries, no federation).

### 2.2 Router Structure

```typescript
// src/server/api/root.ts
export const appRouter = createTRPCRouter({
  workout:   workoutRouter,
  cardio:    cardioRouter,
  nutrition: nutritionRouter,
  bodyWeight: bodyWeightRouter,
  exercises:  exerciseRouter,
  ai:         aiRouter,
  user:       userRouter,
});

// src/server/api/routers/workout.ts
export const workoutRouter = createTRPCRouter({
  // Start a new session (returns session ID for live-logging)
  startSession:    protectedProcedure
    .input(z.object({ name: z.string().optional(), type: z.enum(['strength', 'cardio', 'mixed']) }))
    .mutation(({ ctx, input }) => { /* ... */ }),

  // Add an exercise to an active session
  addExercise:    protectedProcedure
    .input(z.object({ sessionId: z.string().uuid(), exerciseId: z.string().uuid(), order: z.number() }))
    .mutation(({ ctx, input }) => { /* ... */ }),

  // Log a set
  logSet:         protectedProcedure
    .input(LogSetInput)  // Zod schema
    .mutation(({ ctx, input }) => { /* includes PR check */ }),

  // Complete and finalize a session
  completeSession: protectedProcedure
    .input(z.object({ sessionId: z.string().uuid(), notes: z.string().optional(), rpe: z.number().min(1).max(10).optional() }))
    .mutation(({ ctx, input }) => { /* triggers PR check sweep */ }),

  // Paginated history
  history:        protectedProcedure
    .input(z.object({
      cursor:   z.string().uuid().optional(), // cursor-based pagination
      limit:    z.number().min(1).max(50).default(20),
      type:     z.enum(['strength', 'cardio', 'mixed']).optional(),
      fromDate: z.string().optional(),        // ISO date string
      toDate:   z.string().optional(),
    }))
    .query(({ ctx, input }) => { /* ... */ }),

  // Single session detail (full sets)
  session:        protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(({ ctx, input }) => { /* ... */ }),

  // Exercise-specific history (for progression charts)
  exerciseHistory: protectedProcedure
    .input(z.object({ exerciseId: z.string().uuid(), limit: z.number().default(20) }))
    .query(({ ctx, input }) => { /* ... */ }),

  // PR summary
  personalRecords: protectedProcedure
    .input(z.object({ exerciseId: z.string().uuid().optional() }))
    .query(({ ctx, input }) => { /* ... */ }),
});
```

```typescript
// src/server/api/routers/nutrition.ts
export const nutritionRouter = createTRPCRouter({
  // Search food database (hits cache first, then external API)
  searchFood:  protectedProcedure
    .input(z.object({ query: z.string().min(2), limit: z.number().default(10) }))
    .query(({ ctx, input }) => { /* ... */ }),

  // Log a food entry to a meal
  logFood:     protectedProcedure
    .input(LogFoodInput)
    .mutation(({ ctx, input }) => { /* ... */ }),

  // Parse meal photo → macro estimate (async, returns jobId)
  parsePhoto:  protectedProcedure
    .input(z.object({ photoUrl: z.string().url() }))
    .mutation(({ ctx, input }) => { /* returns { jobId, status: 'pending' } */ }),

  // Poll photo parse result
  photoResult: protectedProcedure
    .input(z.object({ jobId: z.string().uuid() }))
    .query(({ ctx, input }) => { /* returns { status, entries? } */ }),

  // Daily nutrition summary
  dailySummary: protectedProcedure
    .input(z.object({ date: z.string() }))
    .query(({ ctx, input }) => { /* calories, macros, meal breakdown */ }),

  // Date-range aggregation for charts
  trend:        protectedProcedure
    .input(z.object({ fromDate: z.string(), toDate: z.string(), granularity: z.enum(['day', 'week']) }))
    .query(({ ctx, input }) => { /* daily/weekly calorie + macro totals */ }),
});
```

```typescript
// src/server/api/routers/ai.ts
export const aiRouter = createTRPCRouter({
  // Chat with AI coach (streaming response)
  chat:           protectedProcedure
    .input(z.object({
      conversationId: z.string().uuid().optional(), // null = new conversation
      message:        z.string().min(1).max(2000),
    }))
    .mutation(({ ctx, input }) => { /* assembles context, calls LLM, streams back */ }),

  // Fetch unread proactive insights
  insights:       protectedProcedure
    .query(({ ctx }) => { /* returns unread ai_insights */ }),

  // Mark insight as read/dismissed
  dismissInsight: protectedProcedure
    .input(z.object({ id: z.string().uuid(), action: z.enum(['read', 'dismiss']) }))
    .mutation(({ ctx, input }) => { /* ... */ }),

  // Conversation history list
  conversations:  protectedProcedure
    .query(({ ctx }) => { /* list of past conversations */ }),

  // Messages in a conversation
  messages:       protectedProcedure
    .input(z.object({ conversationId: z.string().uuid(), cursor: z.string().optional() }))
    .query(({ ctx, input }) => { /* paginated messages */ }),
});
```

### 2.3 Pagination Pattern: Cursor-Based (Not Offset)

For workout history and nutrition logs, use cursor-based pagination. Offset pagination (`LIMIT 20 OFFSET 40`) degrades on large datasets — it still scans 60 rows. Cursor pagination uses an indexed column.

```typescript
// Server-side cursor pagination pattern
async function getWorkoutHistory(userId: string, cursor?: string, limit = 20) {
  const sessions = await db.workout_sessions.findMany({
    where: {
      user_id: userId,
      ...(cursor ? { started_at: { lt: new Date(cursor) } } : {}),
    },
    orderBy: { started_at: 'desc' },
    take: limit + 1, // fetch one extra to determine if there's a next page
  });

  const hasMore = sessions.length > limit;
  const items = hasMore ? sessions.slice(0, -1) : sessions;
  const nextCursor = hasMore ? items[items.length - 1]!.started_at.toISOString() : null;

  return { items, nextCursor };
}
```

**Date filtering:** Accept ISO date strings (`fromDate`, `toDate`) and convert to `TIMESTAMPTZ` at the DB boundary, not in the client.

---

## 3. AI Coaching Architecture

**Confidence: MEDIUM** — LLM integration patterns are evolving rapidly. Patterns below are sound as of 2025 but LLM APIs change frequently. Validate against current Claude/OpenAI docs before implementing.

### 3.1 Context Assembly Strategy

The core challenge: the LLM needs enough user data to give useful advice, but context windows have token limits and cost money.

**Recommended approach: Structured Summary Context + Recent Raw Data**

Do NOT dump entire database history into the context. Assemble a structured "coaching brief" for each request.

```typescript
interface CoachingContext {
  // Section 1: User profile (~200 tokens)
  user: {
    goal: string;              // 'lose_fat'
    goalDescription: string;   // user's own words
    coachingStyle: string;
    heightCm: number;
    currentWeightKg: number;   // latest body weight entry
    targetWeightKg?: number;
  };

  // Section 2: Recent training summary (~400 tokens)
  training: {
    last30Days: {
      sessionCount: number;
      totalVolumeTonnes: number;
      topExercises: Array<{ name: string; maxWeightKg: number; recentSets: string }>;
      avgSessionsPerWeek: number;
    };
    keyPRs: Array<{ exercise: string; weight: number; reps: number; date: string }>;
    recentWorkouts: Array<{
      date: string;
      name: string;
      exercises: string; // "Bench: 80kg×5, 80kg×5, 80kg×4"
    }>; // last 5 sessions max
  };

  // Section 3: Nutrition summary (~300 tokens)
  nutrition: {
    last7Days: {
      avgCalories: number;
      avgProteinG: number;
      avgCarbsG: number;
      avgFatG: number;
      trackingCompleteness: number; // % of days with logs
    };
    trend: 'increasing' | 'decreasing' | 'stable';
  };

  // Section 4: Body weight trend (~150 tokens)
  bodyWeight: {
    currentKg: number;
    4WeekChangeKg: number;
    trend: 'gaining' | 'losing' | 'stable';
    recent: Array<{ date: string; weightKg: number }>; // last 14 entries
  };

  // Section 5: Conversation history (variable, budget remainder)
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
}
```

**Token budget allocation (approximate for 8K context window):**

| Section | Tokens | Priority |
|---------|--------|----------|
| System prompt | ~500 | Fixed |
| User profile | ~200 | Always include |
| Training summary (30d) | ~400 | Always include |
| Nutrition summary (7d) | ~300 | Always include |
| Body weight trend | ~150 | Always include |
| Recent workouts (raw) | ~600 | Always include |
| Conversation history | ~1500 | Include up to budget |
| User's current message | ~200 | Always include |
| Output reserve | ~4000 | Reserved for response |

**Total used context:** ~3,850 of 8,000 (leaves meaningful output budget)

### 3.2 RAG vs Full-Context — Recommendation: Full Summary Context

For a personal fitness app at v1 scale, RAG (Retrieval-Augmented Generation) is over-engineering.

| Approach | When to Use | FitTrack Fit |
|----------|-------------|--------------|
| Full raw history dump | User has <3 months data, small token budget | Fragile — costs spike quickly |
| Structured summary (recommended) | General Q&A, trend analysis | Best fit for v1 |
| RAG with vector search | "What did I eat on March 14?" specific recall | Phase 2+, when users need episodic recall |
| Fine-tuned model | High-volume app, consistent domain | Overkill for v1 |

**Why structured summary beats RAG for v1:**
- RAG requires a vector database (additional infrastructure)
- Fitness data is inherently aggregatable — trends matter more than individual data points
- The AI can answer "Why am I not losing weight?" from summaries (calorie trend, weight trend, goal) without needing raw episodic recall
- Add RAG later when users ask questions needing specific-date recall

### 3.3 Async vs Sync AI Responses

**Recommendation: Streaming for chat, async jobs for proactive insights**

```
User asks question
      │
      ▼
tRPC mutation fires
      │
      ▼
Assemble context (fast — DB queries)
      │
      ▼
Call LLM API with streaming
      │
      ▼ (Server-Sent Events or WebSocket)
Stream tokens back to UI
      │
      ▼
Save completed message to DB
```

**For chat:** Use streaming responses (SSE). Next.js 13+ App Router supports streaming natively. Claude API and OpenAI both support SSE streaming. This gives users immediate feedback and perceived performance.

```typescript
// Next.js API route for streaming (separate from tRPC for SSE)
// src/app/api/ai/chat/route.ts
export async function POST(req: Request) {
  const { message, conversationId } = await req.json();
  const userId = await getAuthUserId(req);

  const context = await assembleCoachingContext(userId);
  const history = await getConversationHistory(conversationId, { tokenBudget: 1500 });

  const stream = await anthropic.messages.create({
    model: 'claude-3-5-sonnet-latest',
    max_tokens: 1024,
    stream: true,
    system: buildSystemPrompt(context),
    messages: [...history, { role: 'user', content: message }],
  });

  // Return SSE stream directly
  return new Response(
    new ReadableStream({
      async start(controller) {
        for await (const event of stream) {
          if (event.type === 'content_block_delta') {
            controller.enqueue(new TextEncoder().encode(
              `data: ${JSON.stringify({ delta: event.delta.text })}\n\n`
            ));
          }
        }
        controller.close();
      }
    }),
    { headers: { 'Content-Type': 'text/event-stream' } }
  );
}
```

**For proactive insights:** Use background jobs (cron or queue). Do not generate proactive insights synchronously on page load — that would block the page and cost tokens on every visit.

```
Daily cron job (e.g., 6 AM UTC)
      │
      ▼
For each active user:
  1. Query last 7 days of data
  2. Run insight detection rules (calorie deficit gap, plateau detection, etc.)
  3. If rule fires and no recent insight of same type: call LLM to write insight
  4. Insert into ai_insights table
      │
      ▼
User loads dashboard → reads from ai_insights (fast, no LLM call)
```

### 3.4 Goal-Aware Prompts

The system prompt must be dynamic and include the user's goal directly:

```typescript
function buildSystemPrompt(context: CoachingContext): string {
  return `You are a personal fitness coach for ${context.user.goalDescription
    ? `a user whose goal is: "${context.user.goalDescription}"`
    : `a user with the primary goal of ${context.user.goal}`
  }.

Coaching style: ${context.user.coachingStyle}.

Current user stats:
- Weight: ${context.bodyWeight.currentKg}kg (${context.bodyWeight.trend} over 4 weeks, ${context.bodyWeight.4WeekChangeKg > 0 ? '+' : ''}${context.bodyWeight.4WeekChangeKg}kg)
- Target: ${context.user.targetWeightKg ?? 'not set'}kg

Training last 30 days:
- ${context.training.last30Days.sessionCount} sessions, avg ${context.training.last30Days.avgSessionsPerWeek.toFixed(1)}/week
- Total volume: ${context.training.last30Days.totalVolumeTonnes.toFixed(1)} tonnes

Nutrition last 7 days:
- Avg ${context.nutrition.last7Days.avgCalories} kcal/day
- Avg protein: ${context.nutrition.last7Days.avgProteinG}g
- Tracking completeness: ${Math.round(context.nutrition.last7Days.trackingCompleteness * 100)}%

Answer questions based on this user's specific data. Be concrete and personalized.
Do not give generic fitness advice — tie recommendations to their actual numbers.
If data is insufficient, say so and ask what you need.`;
}
```

---

## 4. Food Database Integration

**Confidence: HIGH** — Open Food Facts is well-established; caching patterns are standard.

### 4.1 External API Strategy

**Recommended primary source: Open Food Facts** (free, open, large database, no API key required for basic use). **Fallback: USDA FoodData Central** (authoritative US data, free API key).

Do NOT use FatSecret as primary — it requires paid API access above free tier limits.

```typescript
// src/server/services/food-search.ts

class FoodSearchService {
  async search(query: string, limit = 10): Promise<FoodItem[]> {
    // 1. Search local cache first
    const cached = await db.food_items.findMany({
      where: {
        name: { contains: query, mode: 'insensitive' },
        source: { not: 'custom' },
        // Only return if freshly cached
        last_fetched_at: { gte: new Date(Date.now() - CACHE_TTL_MS) }
      },
      take: limit,
    });

    if (cached.length >= limit) return cached;

    // 2. Query external API
    const external = await this.fetchFromOpenFoodFacts(query, limit);

    // 3. Upsert into local cache
    await this.upsertFoodItems(external);

    return external;
  }

  private async fetchFromOpenFoodFacts(query: string): Promise<FoodItem[]> {
    const res = await fetch(
      `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&json=1&fields=id,product_name,brands,nutriments`
    );
    const data = await res.json();
    return data.products.map(this.mapToFoodItem);
  }
}
```

### 4.2 Caching Strategy

**Cache tier 1: PostgreSQL `food_items` table** (persistent, shared across all users). TTL: 7 days for re-fetch, but never delete. External API items are cached with `last_fetched_at`; stale items are re-fetched when queried.

**Cache tier 2: In-memory (Redis or memory) for hot queries** (optional, add if search latency becomes an issue). Common searches like "chicken breast", "oats", "banana" should be served from memory.

```typescript
// TTL constants
const FOOD_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const FOOD_NEVER_EXPIRE = true; // custom/verified items never expire

// Cache key strategy for Redis (if added)
const cacheKey = (query: string) => `food:search:${query.toLowerCase().trim()}`;
```

**Why 7-day TTL:** Nutritional data for packaged foods changes infrequently. A week-old cache is accurate enough. User-created custom items never expire (they own the data).

### 4.3 Custom Food Entries

When a user can't find a food item, they enter macros manually. This creates a `food_items` row with `source = 'custom'` and `created_by = userId`. Custom items are private to the creating user (enforced by RLS or application-level filter).

```typescript
// Custom food creation
async function createCustomFoodItem(userId: string, input: CustomFoodInput): Promise<FoodItem> {
  // Normalize to per-100g (user might enter per-serving)
  const scaleFactor = 100 / input.servingSizeG;
  return db.food_items.create({
    data: {
      source: 'custom',
      name: input.name,
      calories_per_100g: input.calories * scaleFactor,
      protein_per_100g: input.proteinG * scaleFactor,
      carbs_per_100g: input.carbsG * scaleFactor,
      fat_per_100g: input.fatG * scaleFactor,
      created_by: userId,
      is_verified: false,
    }
  });
}
```

---

## 5. Performance Considerations

**Confidence: HIGH** — These are standard PostgreSQL optimization patterns.

### 5.1 Critical Indexes

Without these indexes, queries degrade linearly with data growth:

```sql
-- Workout history queries (most common query pattern)
CREATE INDEX idx_workout_sessions_user_date ON workout_sessions (user_id, started_at DESC);

-- Exercise-specific history (progression charts)
CREATE INDEX idx_workout_exercises_user_exercise ON workout_exercises (user_id, exercise_id);

-- Set lookup for a given exercise entry
CREATE INDEX idx_workout_sets_exercise ON workout_sets (workout_exercise_id);

-- Nutrition log queries
CREATE INDEX idx_meals_user_date ON meals (user_id, logged_date DESC);
CREATE INDEX idx_meal_entries_meal ON meal_entries (meal_id);

-- Body weight trend
CREATE INDEX idx_body_weight_user_date ON body_weight_entries (user_id, logged_date DESC);

-- AI insights
CREATE INDEX idx_ai_insights_user_unread ON ai_insights (user_id, is_read, generated_at DESC);

-- Food search (partial index for name search)
CREATE INDEX idx_food_items_name_trgm ON food_items USING gin (name gin_trgm_ops);
-- Requires: CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

**The `pg_trgm` extension** enables fuzzy text search on food names without external search infrastructure. "chikn brest" will match "Chicken Breast". This avoids needing Elasticsearch/Typesense for v1.

### 5.2 Chart Data Aggregation

**Problem:** Rendering a "calories per day for the last 90 days" chart naively requires joining `meals` and `meal_entries` for thousands of rows.

**Solution: Compute aggregations in the database, not application layer.**

```sql
-- Weekly volume aggregation (example SQL)
SELECT
  DATE_TRUNC('week', ws.started_at) AS week,
  SUM(s.weight_kg * s.reps)         AS total_volume_kg,
  COUNT(DISTINCT ws.id)             AS session_count
FROM workout_sessions ws
JOIN workout_exercises we ON we.workout_session_id = ws.id
JOIN workout_sets s       ON s.workout_exercise_id = we.id
WHERE ws.user_id = $1
  AND ws.started_at >= NOW() - INTERVAL '90 days'
  AND s.set_type = 'working'
GROUP BY week
ORDER BY week;
```

Run this query once per chart load — it uses the indexed `user_id + started_at` composite index and PostgreSQL aggregation, which is far faster than fetching all rows and summing in TypeScript.

**For daily nutrition charts:**

```sql
-- Daily calorie total (efficient version)
SELECT
  logged_date,
  SUM(calories) AS total_calories,
  SUM(protein_g) AS total_protein,
  SUM(carbs_g)   AS total_carbs,
  SUM(fat_g)     AS total_fat
FROM meal_entries me
JOIN meals m ON m.id = me.meal_id
WHERE m.user_id = $1
  AND m.logged_date BETWEEN $2 AND $3
GROUP BY logged_date
ORDER BY logged_date;
```

### 5.3 AI Response Latency

**Problem:** LLM calls take 1-5 seconds. This is unacceptable for a page-blocking operation.

**Solutions by scenario:**

| Scenario | Approach | Latency |
|----------|----------|---------|
| Chat question | Streaming SSE (tokens appear as generated) | First token in ~0.5s |
| Dashboard coaching summary | Pre-generate nightly, read from cache | ~0ms (reads DB) |
| Proactive insights | Background cron, stored in DB | ~0ms (reads DB) |
| Meal photo parsing | Async job with polling | UX shows spinner, resolves in 3-8s |

**Pre-generate daily coaching summary:**

```typescript
// Run nightly for each active user — result stored in ai_insights
// User loads dashboard → reads pre-generated summary (instant)
async function generateDailySummary(userId: string) {
  const context = await assembleCoachingContext(userId);
  const hasSufficientData = context.training.last30Days.sessionCount >= 3;

  if (!hasSufficientData) return; // Skip if not enough data yet

  const response = await anthropic.messages.create({
    model: 'claude-3-5-sonnet-latest',
    max_tokens: 300,
    system: buildSystemPrompt(context),
    messages: [{ role: 'user', content: 'Give me a 2-3 sentence coaching summary of my progress this week and one specific action to take.' }],
  });

  await db.ai_insights.create({
    data: {
      user_id: userId,
      insight_type: 'daily_summary',
      content: response.content[0].text,
      generated_at: new Date(),
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h expiry
    }
  });
}
```

### 5.4 Workout History Query (2 Years of Logs)

With 2 years of data, a user might have ~400+ sessions. Never `SELECT *` from workout history without a date filter.

**Always filter by date range on indexed column:**

```typescript
// Bad: scans all sessions
const all = await db.workout_sessions.findMany({ where: { user_id: userId } });

// Good: scans only 30-day window using index
const recent = await db.workout_sessions.findMany({
  where: {
    user_id: userId,
    started_at: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
  },
  orderBy: { started_at: 'desc' },
  include: { workout_exercises: { include: { workout_sets: true } } }
});
```

**For "all-time PR" queries:** Use the `personal_records` table (already materialized). Never compute PRs by scanning all sets.

---

## 6. Multi-Tenancy Patterns

**Confidence: HIGH** — PostgreSQL RLS is a well-established, production-proven pattern.

### 6.1 PostgreSQL Row-Level Security

RLS enforces data isolation at the database level, independent of application logic. Even if a bug bypasses application auth, the database rejects unauthorized reads.

```sql
-- Enable RLS on all user-data tables
ALTER TABLE workout_sessions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_exercises    ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_sets         ENABLE ROW LEVEL SECURITY;
ALTER TABLE meals                ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_entries         ENABLE ROW LEVEL SECURITY;
ALTER TABLE body_weight_entries  ENABLE ROW LEVEL SECURITY;
ALTER TABLE personal_records     ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_conversations     ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_messages          ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_insights          ENABLE ROW LEVEL SECURITY;

-- Create policies (example for workout_sessions)
CREATE POLICY user_isolation ON workout_sessions
  USING (user_id = current_setting('app.current_user_id')::UUID);

-- Set the user context at the start of each request
-- In your Prisma/db client setup:
-- await db.$executeRaw`SELECT set_config('app.current_user_id', ${userId}, true)`;
```

**Important caveats with Prisma + RLS:**
- Prisma does not natively support setting session variables before each query. You need a middleware or a raw `$executeRaw` call at the start of each request context.
- Alternatively, use a separate database role per user (complex, not recommended for v1) or rely on application-level filtering with RLS as a safety net.
- For v1, pragmatic approach: **application-level `where: { user_id: userId }` on every query** as the primary guard, with RLS enabled as a defense-in-depth layer.

### 6.2 Middleware Auth Guard (Application Layer)

```typescript
// src/server/api/trpc.ts

// Protected procedure — base for all authenticated endpoints
export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.session?.user?.id) {
    throw new TRPCError({ code: 'UNAUTHORIZED' });
  }

  // Set DB session variable for RLS (if using RLS)
  await ctx.db.$executeRaw`SELECT set_config('app.current_user_id', ${ctx.session.user.id}, true)`;

  return next({
    ctx: {
      ...ctx,
      // Guaranteed non-null userId in all downstream procedures
      userId: ctx.session.user.id,
    },
  });
});
```

**Every tRPC procedure that touches user data must use `protectedProcedure`.** The middleware pattern ensures this is enforced at the router layer, not scattered through individual handlers.

### 6.3 Data Isolation Guarantees

Three-layer defense model:

```
Layer 1: Session middleware (UNAUTHORIZED if no session)
    │
    ▼
Layer 2: Application where clauses (user_id = ctx.userId on every DB query)
    │
    ▼
Layer 3: PostgreSQL RLS policies (DB-level enforcement)
```

**Exercise library special case:** The global exercise catalog (`exercises` table, `created_by = NULL`) is readable by all users. Custom exercises (`created_by = userId`) should only be visible to the creating user. Enforce this with:

```sql
-- RLS for exercises: see global (created_by IS NULL) or own custom exercises
CREATE POLICY exercise_visibility ON exercises
  USING (
    created_by IS NULL
    OR created_by = current_setting('app.current_user_id')::UUID
  );
```

### 6.4 Preventing Indirect Access

Watch for these indirect access patterns:

```typescript
// WRONG: user can pass any sessionId and read another user's session
const session = await db.workout_sessions.findUnique({ where: { id: input.sessionId } });

// CORRECT: always scope by userId
const session = await db.workout_sessions.findFirst({
  where: { id: input.sessionId, user_id: ctx.userId }
});
// Returns null if session belongs to another user (not an error — attacker learns nothing)
```

**Pattern:** Always add `user_id: ctx.userId` to lookup queries as a WHERE clause, even when looking up by primary key. This is cheap (the index will be used) and prevents IDOR (Insecure Direct Object Reference) vulnerabilities.

---

## Component Boundaries

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| `workoutRouter` | CRUD for sessions, exercises, sets; PR updates | DB, `aiRouter` (context) |
| `nutritionRouter` | Food search, meal logging, photo parse jobs | DB, Food API service, Vision AI |
| `bodyWeightRouter` | Weight entries, trend queries | DB |
| `aiRouter` | Context assembly, LLM calls, insight delivery | DB, LLM service, all data routers |
| `exerciseRouter` | Global + custom exercise library | DB |
| `userRouter` | Profile, goals, onboarding | DB, `aiRouter` |
| `FoodSearchService` | Food DB API abstraction, caching | External APIs, DB |
| `AIService` | LLM abstraction, context builder, prompt templates | LLM APIs (Claude, etc.) |
| `InsightJobRunner` | Nightly cron, proactive insight generation | DB, `AIService` |

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Computing PRs at Query Time
**What:** `SELECT MAX(weight_kg) FROM workout_sets WHERE exercise_id = ? AND user_id = ?` on every dashboard load.
**Why bad:** Full table scan grows linearly with user's history. With 2 years of sets, this is 10,000+ rows.
**Instead:** Maintain the `personal_records` materialized table, updated on session completion.

### Anti-Pattern 2: Dumping Raw DB Rows into AI Prompt
**What:** Fetching all meal entries, all sets, all weight entries and concatenating them into a prompt.
**Why bad:** Quickly hits token limits, costs money per query, and raw data isn't what the LLM needs — summaries and trends are.
**Instead:** Assemble the structured `CoachingContext` summary (see section 3).

### Anti-Pattern 3: Single `logs` Table with Type Discriminator
**What:** One `activity_logs` table with a `type` column and nullable columns for every possible metric.
**Why bad:** Sparse schema is hard to query, hard to validate, and makes indexing inefficient.
**Instead:** Separate tables for strength sets and cardio sessions (as modeled above).

### Anti-Pattern 4: Offset Pagination on History
**What:** `LIMIT 20 OFFSET 200` for page 10 of workout history.
**Why bad:** PostgreSQL must still read and discard 200 rows. Gets slower as users page deeper.
**Instead:** Cursor-based pagination using the indexed `started_at` timestamp.

### Anti-Pattern 5: Storing Food Macros Only on Food Item (Not Denormalized to Log)
**What:** `meal_entries` stores only `food_item_id` and `quantity_g` — macros looked up from `food_items` at read time.
**Why bad:** If the food item's data changes (external API re-fetch), historical logs change retroactively. Violates data integrity.
**Instead:** Denormalize macros into `meal_entries` at time of logging (as modeled above).

### Anti-Pattern 6: Blocking Page Load on AI API Call
**What:** On dashboard render, call the LLM to generate a coaching summary and wait for it.
**Why bad:** 2-5 second page load. LLM outages block the entire app.
**Instead:** Pre-generate summaries via nightly cron job. Dashboard reads from `ai_insights` table (instant).

---

## Scalability Considerations

| Concern | At 100 users | At 10K users | At 100K users |
|---------|--------------|--------------|---------------|
| Workout queries | Single DB, no issues | Add read replica for analytics | Partition by user_id or date |
| Food search | pg_trgm on single DB | Add Redis cache for hot searches | Consider Typesense/Algolia |
| AI coaching | Direct LLM calls fine | Queue AI requests, rate limit | LLM request queue + cost controls |
| AI insight generation | Single cron job | Distributed job queue (BullMQ) | Batched per-user jobs with priority |
| DB size | ~50MB | ~5GB (indexes included) | Partition `workout_sets`, `meal_entries` |
| Photo parsing | Synchronous via LLM API | Async queue (BullMQ/pg-boss) | Same, scale workers |

---

## Sources

**Confidence note:** WebSearch was unavailable during this research session. All findings are drawn from training data (knowledge cutoff August 2025). Confidence levels:

| Area | Confidence | Notes |
|------|------------|-------|
| PostgreSQL schema design | HIGH | Well-established relational patterns |
| tRPC recommendation | HIGH | Dominant pattern for Next.js/TS as of 2025 |
| RLS multi-tenancy | HIGH | PostgreSQL official feature, widely documented |
| Cursor-based pagination | HIGH | Standard pattern, well-documented |
| AI context assembly | MEDIUM | Rapidly evolving; validate token counts against current Claude/OpenAI limits |
| Open Food Facts API | MEDIUM | API structure may have changed; verify endpoint format before implementation |
| pg_trgm fuzzy search | HIGH | PostgreSQL extension, stable since PostgreSQL 9 |
| Streaming SSE for AI chat | HIGH | Supported by Next.js App Router + Anthropic/OpenAI SDKs |

**Key references to verify before implementation:**
- Anthropic Claude API streaming docs: `https://docs.anthropic.com/en/api/messages-streaming`
- Open Food Facts API: `https://world.openfoodfacts.org/data`
- USDA FoodData Central API: `https://fdc.nal.usda.gov/api-guide.html`
- tRPC documentation: `https://trpc.io/docs`
- PostgreSQL RLS documentation: `https://www.postgresql.org/docs/current/ddl-rowsecurity.html`
- Prisma RLS patterns: `https://www.prisma.io/docs`
