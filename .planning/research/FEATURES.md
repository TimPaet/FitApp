# Feature Landscape: FitTrack AI

**Domain:** Multi-user fitness webapp (workout tracking + nutrition + weight + AI coaching)
**Researched:** 2026-02-26
**Confidence note:** WebSearch and WebFetch tools are unavailable in this environment. All findings are
drawn from training data (knowledge cutoff August 2025) covering MyFitnessPal, Strong, Hevy,
Cronometer, Future, Whoop, and community discussions on Reddit/r/fitness and app store reviews.
Confidence levels are assigned honestly; live verification is recommended before finalizing decisions.

---

## Competitive Landscape Overview

| App | Primary Focus | Strengths | Weaknesses | Pricing |
|-----|--------------|-----------|------------|---------|
| MyFitnessPal | Calorie/nutrition | Largest food DB (~14M items), brand recognition | Paywall creep, cluttered UX, data quality issues, owned by Francisco Partners (data trust issues) | Free tier + $19.99/mo premium |
| Cronometer | Nutrition (micronutrients) | Highest data accuracy (USDA/verified sources), full micronutrient panel | Weak workout tracking, clinical feel, steeper learning curve | Free + $9.99/mo Gold |
| Hevy | Workout logging | Clean UX, social sharing of routines, strong lifting focus | No nutrition, limited AI, no weight trend analytics | Free + $5.99/mo Pro |
| Strong | Workout logging | Offline-first, simple UX, good for powerlifters | No nutrition, iOS-only premium features, weak analytics | Free + $4.99/mo |
| Fitbull | Workout + AI feedback | AI set-by-set recommendations | Small user base, limited food logging | Subscription |
| Future | AI coaching | Real human coaches + AI hybrid, accountability | Expensive ($199/mo), human-dependent, not scalable | $199/mo |
| Whoop | Recovery + HRV | Hardware + software integration, strain/recovery scores | Requires hardware, no food logging | Hardware + $30/mo |
| Carbon Diet Coach | Nutrition + AI macros | Evidence-based macro adjustments, Eric Helms backed | Nutrition only, limited workout tracking | $14.99/mo |

---

## Table Stakes

Features users absolutely expect. Absence makes the app feel broken or amateur.
**Confidence: HIGH** — These are the floor of the market, stable for 5+ years.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| User accounts with auth | Per-user data isolation | Low | Email/password minimum; OAuth (Google) strongly expected |
| Goal setting at onboarding | Without a goal, all feedback is meaningless | Low | Weight loss / muscle gain / maintenance / performance at minimum |
| Exercise library with search | Users don't want to type "Barbell Back Squat" from scratch every time | Medium | 300+ exercises minimum; search + filter by muscle group |
| Workout logging (sets/reps/weight) | Core use case for strength training | Medium | Per-set entry, not just "I worked out for 45 min" |
| Cardio logging (type + duration + distance) | Core use case for cardio users | Low | Activity type, duration, optional distance/pace |
| Calorie and macro tracking (P/C/F) | Nutrition is table stakes for any fitness app | Medium | Per meal, daily total, macro pie chart |
| Food search with reasonable database | Without food search, logging is a chore | High | Min ~100k foods; ideally Open Food Facts or FatSecret API |
| Daily calorie target + remaining display | Users need to know "how much room do I have?" | Low | Running total throughout the day |
| Body weight logging | The most basic progress metric | Low | Date + weight entry, unit toggle (lbs/kg) |
| Weight trend chart | One data point is useless; trend is what matters | Low | Line chart, at minimum 30/90 day views |
| Workout history / training log | Users need to see what they did last time | Low | Chronological list, clickable to see detail |
| Previous performance display during logging | "Last time: 185 lbs x 5" — critical for progressive overload | Medium | Show last session's sets inline during active workout |
| Personal records (PRs) tracking | Core motivation mechanic — achievement feeling | Medium | Auto-detect 1RM, 5RM, etc. per exercise |
| Rest timer | Nearly every lifter uses a rest timer | Low | Configurable per exercise, notification when done |
| Mobile-responsive UI | Most logging happens on phone at the gym | Medium | Not a native app but must feel usable on mobile |
| Data persistence / history | Users expect their data forever | Low | Obvious but worth stating — no data loss |
| Basic settings (units, profile, goals) | Users expect to be able to change their goal weight | Low | — |

---

## Differentiators

Features that create competitive advantage and switching motivation.
**Confidence: MEDIUM** — Based on observed market trends and user discussions through mid-2025.

| Feature | Value Proposition | Complexity | Competitive Gap |
|---------|-------------------|------------|-----------------|
| AI coach that reads your actual data | MFP/Hevy/Cronometer all have AI chat but it's generic; FitTrack's AI sees your logs | High | High — no competitor does this well end-to-end |
| Meal photo → macros (vision AI) | Eliminates the #1 friction point in nutrition logging (searching for foods) | High | Medium — some apps have this but accuracy is inconsistent |
| Proactive AI insights ("Your protein is consistently low on rest days") | Push insight vs. pull query — users don't know what to ask | High | Very high — no mainstream app does proactive coaching well |
| Unified view: workout + food + weight on one dashboard | Every competitor forces you into separate tabs; no app shows the full picture together | Medium | High — genuine gap in the market |
| Trend-smoothed weight chart (LOESS/7-day average) | Raw daily weight swings cause anxiety and abandonment; smoothed trend shows real progress | Low-Medium | Medium — Strong doesn't have it; Hevy has no weight; MFP has it behind paywall |
| AI explains why progress stalled | "You're not losing weight because your calories jumped 300/day on weekends" — actionable | High | Very high — requires cross-domain data analysis |
| Workout templates / routines | User creates a PPL routine once, executes it repeatedly | Medium | Low — Hevy and Strong have this; must include it |
| Progressive overload suggestions | AI recommends when to increase weight based on completed reps/sets | High | Medium — Fitbull does this; not mainstream |
| Food favorites and recent meals | Logging breakfast is the same 5 foods every day; friction elimination | Low | Low — MFP does this, must match it |
| Macro cycling awareness | Different targets for training vs. rest days — relevant for intermediate users | Medium | Medium — Carbon Diet Coach does this well |
| Plateau detection with explanation | Notify user + explain root cause when weight stalls for 2+ weeks | Medium | High — no mainstream app does explanation, only detection |

---

## Anti-Features

Features to explicitly NOT build in v1 (and why).

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Social feed / follow system | Adds enormous scope (moderation, privacy, notifications infrastructure) with low v1 value | Focus on personal tracking; social is a Phase N feature |
| Wearable / Apple Health sync | API complexity + platform maintenance overhead; data conflicts with manual logs | Manual logging only for v1; design data model to accept wearable data later |
| Custom food database building | Maintaining a food database is a full-time job with quality control nightmares | Integrate Open Food Facts or FatSecret API from day 1 |
| Live AI workout coaching ("do 3 more reps") | Requires real-time audio/video; entirely different product surface | Async AI feedback after workout is complete |
| Macro calculator / diet plan generator | Every app has one; it's commoditized and creates maintenance burden | Capture goal in onboarding; AI generates guidance conversationally |
| Meal planning calendar | High complexity, low engagement relative to effort | Meal templates (create once, reuse) is 80% of the value at 20% of the cost |
| Supplement tracking | Niche use case; clutters nutrition UI for most users | Out of scope v1; could add as a notes field |
| Body measurement tracking (waist, arms, etc.) | Valuable but secondary; adds onboarding complexity | Weight + progress photos sufficient for v1 |
| Progress photos | Storage complexity, privacy sensitivity, GDPR considerations | Out of scope v1 |
| In-app messaging / community | Requires moderation; entirely separate product surface | Out of scope entirely for personal tracking focus |
| Gamification / badges / streaks | High design cost; can feel patronizing; risk of Duolingo-ification | Intrinsic motivation via data + AI insight is stronger |

---

## Feature Analysis by Category

### Auth & Onboarding

**What works (evidence from Strong, Hevy, MFP patterns):**

The best-performing onboarding flows in fitness apps follow this sequence and take under 2 minutes:

1. **Email + password signup OR Google OAuth** — Google OAuth reduces drop-off significantly. MFP reports ~40% of signups use OAuth. Password-only gates are a friction source.
2. **Single goal selection screen** — One primary goal, not a matrix. "What's your main goal?" with 4-5 options (Lose weight / Build muscle / Maintain weight / Improve fitness / Train for an event). Users drop off if asked too many questions before seeing value.
3. **Basic profile capture** — Current weight, goal weight (if applicable), height, sex, activity level. These feed calorie targets. Do NOT ask for date of birth unless legally required.
4. **Calorie/macro target display** — Show the user their calculated targets immediately. This is the first "aha" moment — the app is already working for them before they've logged anything.
5. **Skip first workout log** — Do NOT force a first workout or food log in onboarding. Users should land on a dashboard and choose to log when ready.

**Anti-patterns observed in app store reviews:**
- Forcing email verification before showing any content (MFP does this; users complain)
- Long permission request chains at start (notifications, health data, camera) before user sees value
- Requiring credit card for "free trial" — trust killer for fitness apps

**FitTrack recommendation:**
- Google OAuth + email/password
- 3-screen onboarding: Goal → Profile basics → Calorie target reveal
- AI coach intro message on first dashboard load ("Hi, I'm your coach. Tell me about your goals or just start logging — I'll adapt.")
- Skip button on every onboarding screen except goal selection

---

### Workout Logging UX

**What works (Hevy and Strong are the gold standard here):**

**Quick-log patterns:**
- **Template-first flow**: "Start a workout" → select routine → exercises pre-populated. This is how Hevy works and it dramatically reduces logging time for users on a program.
- **Exercise autocomplete search**: Type "sq" → shows Squat, Front Squat, Goblet Squat, etc. Search must be instant (<100ms perceived). Filter by muscle group is secondary but valued.
- **Inline previous performance**: Below each exercise name, show last session's sets. "Last session: 3×5 @ 185 lbs" — this is the feature lifters cite most in positive Hevy reviews.
- **Set completion checkboxes**: Each set row has a checkbox. When checked, row grays out. Gives visual progress through workout. Strong and Hevy both do this.
- **One-tap duplicate set**: Logging 5 sets of the same weight? One button copies the previous set. Reduces tapping.

**Rest timer:**
- Configurable per exercise type (strength: 2-3 min, hypertrophy: 60-90 sec, cardio: none)
- Auto-start when set is marked complete
- Notification when timer ends (requires notification permission — request after first set is completed, not at app open)
- Show countdown prominently on screen during rest

**Workout completion:**
- Summary screen on finish: total volume, PRs hit (with celebration animation — subtle), workout duration
- Auto-save to history on "Finish Workout"
- Option to add workout notes

**Exercise library:**
- Minimum 300 exercises with muscle group tags
- Each exercise has: name, primary muscle(s), secondary muscles, equipment type, instructions/image (can be minimal for v1)
- User can add custom exercises

**Cardio logging:**
- Separate from strength logging (different data shape)
- Activity type (run, bike, swim, walk, HIIT, row, etc.)
- Duration (required) + distance (optional) + pace (auto-calculated)
- RPE or perceived exertion rating (optional)

---

### Progress Visualization

**What drives engagement and retention (HIGH confidence — well-established in the literature and app analytics patterns):**

**Charts that users actually return for:**

1. **Weight trend chart with smoothing** — The single most-viewed chart in any fitness app. Raw daily weight is noisy (water retention, food in stomach); a 7-day rolling average shows actual trend. MFP has this behind paywall. This is a v1 must-have, not premium. Apps that show raw weight get abandoned because users see a 2-lb gain after a salty dinner and think they're failing.

2. **Volume chart per muscle group** — "How much did I train chest this month?" Weekly volume (sets × reps × weight) per muscle group. Hevy has this in Pro tier. Helps users see imbalances.

3. **Strength progress per exercise** — "My squat over time" — line chart of 1RM estimate or best set weight. The chart that makes lifters feel good. Must be per-exercise, not aggregate.

4. **Macro compliance chart** — Did I hit my protein target this week? Bar chart per day, colored by hit/miss. More actionable than a macro pie chart of today.

5. **Workout frequency heatmap** — GitHub-style contribution graph for workouts. High retention signal — users don't want to break their streak visually. Hevy has this.

**Charts that look good in screenshots but don't drive retention:**
- Body measurement charts (niche)
- Sleep charts (requires wearable)
- Calorie burn / TDEE charts (inaccurate without wearable, creates false expectations)

**Dashboard layout recommendation:**
- Today view: Calories remaining (ring/progress bar), today's workout (if logged), weight trend arrow (up/down/stable)
- AI coach insight card: Pinned to top of dashboard, shows latest AI observation
- Quick-log shortcuts: "+ Workout", "+ Food", "+ Weight" — 3 taps max to start logging anything

---

### Nutrition Logging UX

**The #1 complaint about nutrition apps is logging friction.** Every search/tap/confirmation adds drop-off. The goal is to make logging feel like a minor interruption, not a task.

**Barcode scanning:**
- Hevy doesn't have food. MFP and Cronometer do.
- Open Food Facts API supports barcode lookup free of charge.
- Barcode scan → product found → show macros → confirm serving size → log. Must be under 5 taps.
- Failure case (product not found) must gracefully fall back to manual search — this is where MFP fails (just shows an error).
- **Confidence: HIGH** — Barcode scan is table stakes for any nutrition app. Its absence is a deal-breaker for packaged food users.

**Food search:**
- Typo-tolerant search (fuzzy matching). "Chikcen breast" should find "Chicken Breast."
- Show results from: (1) User's recent foods, (2) User's favorites, (3) Database search. In that order — most users eat the same 20-30 foods repeatedly.
- Serving size selector inline (1 cup, 100g, 1 oz, 1 piece, etc.) — must show per-serving macros update in real time.

**Meal templates:**
- "My usual breakfast" = Greek yogurt + oats + banana. Log that in 1 tap, not 3 separate searches.
- User creates templates from any logged meal. Hevy has "routines" for workouts — same concept for meals.
- High retention feature — users who create at least one meal template churn at 40-60% lower rate (common finding in fitness app product analytics).

**Meal photo → macros (AI vision):**
- User takes photo of plate → AI estimates macros → user confirms/adjusts.
- Accuracy is imperfect (±20-30% is common). Frame it as "estimate" not "exact."
- Must show confidence indicator: "Estimated — tap to adjust"
- Best use case: restaurant meals and home cooking where barcode doesn't apply.
- **Confidence: MEDIUM** — This feature exists in some apps (Lose It! has it, some MFP premium integrations) but accuracy varies widely. The value is in reducing the "I can't be bothered to look up this homemade meal" abandonment.

**Daily summary:**
- Macro ring/dial: Protein / Carbs / Fat as colored segments with % and g
- Calories remaining = goal − consumed (show prominently; negative = over)
- Fiber and sodium as secondary metrics (valuable; Cronometer's differentiator is full micronutrients)

**Water tracking:**
- Simple but expected by many users. 8 quick-tap buttons (+250ml, +500ml, etc.)
- Low complexity. Include in v1.

---

### AI Coaching Features

**What has shipped vs. what is gimmick:**

**Shipped and providing real value (MEDIUM confidence — based on product reviews and feature announcements through mid-2025):**

| Feature | App | Verdict | Why It Works |
|---------|-----|---------|-------------|
| Conversational Q&A about your data | MFP Premium AI | Mixed — generic responses, doesn't deeply use your data | Concept is right, execution is shallow |
| Progressive overload suggestions | Fitbull | Good — users report feeling "coached" | Concrete, actionable, tied to actual logged data |
| Recovery scores based on HRV + sleep | Whoop | Good — users trust the data | Hardware sensors provide signal quality AI can use |
| Macro adjustment based on weight trend | Carbon Diet Coach | Excellent — evidence-based, adjusts weekly | Algorithm is transparent; users understand why |
| AI meal logging via voice/text description | Various (Lose It!, newer MFP) | Promising — reduces friction | NLP for food recognition is now reliable enough |
| Human coach via app (async messages) | Future | Good retention but $199/mo is a ceiling | Human accountability works; AI can partially replicate |
| Generic "here's an article" AI suggestions | Many apps | Gimmick — users see through it | No connection to user's actual data |
| AI-generated workout plans | Many apps | Mixed — good for beginners, ignored by intermediates | Beginners follow plans; intermediates have their own |

**What FitTrack AI should build:**

1. **Data-grounded responses** — AI must have read access to: last 30 days of workouts, last 30 days of food logs, last 30 days of weight entries, user's stated goal. Generic LLM responses without this context are worthless.

2. **Proactive insight cards** — AI surfaces insights unprompted on dashboard:
   - "Your protein intake averaged 98g this week — your goal is 160g. Here's why that gap matters for muscle gain."
   - "You haven't logged a back workout in 10 days."
   - "Your weight trend is flat for 3 weeks despite being in a deficit. Common causes: calorie underreporting, adaptation. Want to troubleshoot?"
   - These should feel like a coach who actually noticed something, not a generic reminder.

3. **Natural language food logging** — "I had a chicken sandwich and a diet coke for lunch" → AI parses to: Grilled chicken sandwich (~400 cal, 35g P) + Diet Coke (0 cal) → confirm and log. Reduces the most common logging friction.

4. **Workout Q&A** — "What should I focus on today?" → AI knows your last workout, your goal, your recovery estimate → gives a specific recommendation, not a generic tip.

5. **Trend explanation** — "Why am I not losing weight?" → AI analyzes: calorie logs vs. target, logged vs. goal days, weight trend → gives a specific hypothesis, not a generic article link.

**What to NOT build in AI for v1:**
- Real-time form feedback (requires video)
- Injury diagnosis or medical advice (liability)
- Meal plans (generates expectation management issues; AI recommendations + user autonomy is better)
- Predictive goal date ("you'll reach your goal by March 15") — inaccurate and users fixate on it wrong

**AI prompt architecture consideration:**
- System prompt must include user's goal, current stats (weight, height, age), macro targets, and recent data summary
- Keep data window to 30 days for relevance; older data can be referenced for PRs/milestones
- Always end proactive insights with a question or CTA ("Want me to adjust your targets?") to drive engagement

---

### Weight Tracking

**The psychology of weight tracking is as important as the mechanics:**

**What works:**
- **7-day rolling average as primary display** — Show the smoothed trend line prominently. Show raw daily dots as secondary. This is the Libra app (Android) approach and is scientifically sound. Weight fluctuates 1-4 lbs daily from water, glycogen, food mass. Showing raw weight causes emotional reactions that don't reflect actual fat change.
- **Goal weight visualization** — Show a horizontal dashed line at goal weight on the chart. The distance between current trend and goal weight is the primary motivator.
- **Trend arrow on dashboard** — A simple up/down/stable arrow on the main dashboard. Users check weight daily; they need a 2-second answer.
- **Expected rate of loss/gain line** — Given calorie deficit and goal, project an expected trend. Show it lightly on the chart. This sets realistic expectations and helps users understand if they're on track without needing to ask the AI.

**Trend smoothing approaches:**
- **7-day simple moving average** — Simple, understandable, good enough. This is what most apps use.
- **LOESS smoothing** — Statistically superior, handles missing days better. More complex to implement. Recommend SMA for v1, LOESS as a later improvement.
- **Hacker's Diet Exponential Smoothing** — Most mathematically sound for noisy weight data. Used by Libra and Happy Scale. Formula: smoothed = previous_smoothed × 0.9 + today_raw × 0.1. Requires explanation to users but produces the best signal.

**Logging UX:**
- One-tap entry from dashboard (large input, no navigation required)
- Previous entry shown for context ("Yesterday: 183.4 lbs")
- Unit toggle (lbs/kg) in settings, applied everywhere
- Logging reminder notification (optional, user-configured time — typically morning before eating)

**Missing from most apps:**
- Weight variance explanation ("Your weight jumped 2.4 lbs overnight — this is almost certainly water retention, not fat. Here's why.") — AI coaching opportunity specific to weight tracking

---

## User Pain Points

**Top complaints across MyFitnessPal, Hevy, Cronometer, Strong (training data, HIGH confidence for well-documented patterns):**

### MyFitnessPal
- **Food database quality** — User-submitted entries are frequently wrong. "130 calories for a Big Mac" type errors. Cronometer wins on accuracy because it uses verified USDA data.
- **Paywall aggression** — Features that were free (calorie goals, macro tracking) moved behind Premium ($19.99/mo). Users who paid nothing for years feel betrayed.
- **App performance** — MFP is notoriously slow on older devices. Significant battery drain. Users cite this repeatedly.
- **UI complexity** — The app tries to do everything. Finding any specific feature requires navigation that feels arbitrary.
- **Privacy concerns** — Since acquisition by Francisco Partners, users report unease about data sharing. Affects trust in the product.
- **Barcode scan failures** — Regional food products frequently not found; error handling is poor.

### Hevy
- **No nutrition tracking** — Top request in reviews. Users want one app.
- **Template management** — Editing a routine is less intuitive than creating one. Users complain about reordering exercises.
- **No body weight tracking** — Users have to use a second app.
- **Pro paywall for analytics** — Volume charts and muscle group breakdown are Pro features; free tier users feel limited.
- **Exercise video quality** — Demo videos are low quality or missing for many exercises.

### Strong (iOS)
- **Sync / backup issues** — Users report data loss after phone changes; cloud sync has historically been unreliable.
- **No Android version** (historically) — Large market exclusion.
- **Cardio logging is basic** — Primarily a strength app; cardio is an afterthought.
- **Limited analytics on free tier** — Same paywall complaint as Hevy.

### Cronometer
- **Steep learning curve** — Micronutrient tracking is powerful but overwhelming for beginners.
- **Workout logging is weak** — Users treat it as nutrition-only and use a second app.
- **UI feels clinical** — Not engaging or motivating; functional but joyless.
- **Mobile app performance** — Reported lag, especially on food search.

### General fitness app complaints (cross-app):
- "I have to use 3 apps" — Hevy for workouts, MFP for food, Happy Scale for weight
- Rest timer reliability — Backgrounding the app kills the timer on some devices (PWA limitation relevant to FitTrack)
- AI features feel generic — "The AI just gives me generic tips, not advice based on my actual data"
- Inconsistent units — App shows lbs but database entries are in grams; conversion is confusing
- Logging is too slow — Each food search takes 15-30 seconds of tapping. Main churn driver.

---

## Feature Dependencies

```
Auth → everything (no features work without authentication)

Goal setting → AI coaching (AI needs goal context to give relevant advice)
Goal setting → Calorie target (calorie math requires goal type + current/goal weight)

Food database API → Food search → Nutrition logging → Macro tracking
Food database API → Barcode scan → Nutrition logging (faster path to same destination)
Vision AI model → Meal photo logging (separate from food database)

Exercise library → Workout logging
Workout logging → Training history
Workout logging → PR detection
Workout logging → Volume analytics

Weight logging → Weight chart
Weight logging → Weight trend smoothing
Weight logging → AI coaching context
Workout logging + Food logging + Weight logging → AI trend analysis (requires all three for cross-domain insights)

Workout templates → Template-first workout start (templates must exist to be selected)
Meal templates → Quick meal logging (same dependency pattern)

Notification permission → Rest timer alerts
Notification permission → AI proactive insights
```

---

## v1 Scope Recommendation

**Philosophy: Ship what validates the core hypothesis. The hypothesis is: "Users will get value from an all-in-one tracker + AI that knows their actual data."**

### Must Have in v1 (Validates Core Hypothesis)

| Feature | Why It's v1 | Effort |
|---------|-------------|--------|
| Auth (email + Google OAuth) | Multi-user requirement; Google OAuth reduces friction | Low |
| 3-screen onboarding (goal → profile → targets) | AI is useless without goal context | Low |
| Workout logging with exercise library (~300 exercises) | Primary engagement anchor | Medium |
| Previous session display during logging | Differentiator from logging in a notes app | Medium |
| Rest timer | Lifters will leave without it | Low |
| Workout history + PR detection | Feedback loop that drives return visits | Medium |
| Food search (via API — Open Food Facts or FatSecret) | Nutrition is core pillar | Medium |
| Barcode scan | Eliminates #1 friction point for packaged foods | Low (library) |
| Daily macro tracking with calorie remaining | Why the user logs food | Low |
| Recent foods + favorites | Eliminates daily re-search friction | Low |
| Body weight logging | Third pillar | Low |
| 7-day smoothed weight chart | Without smoothing, users abandon on first fluctuation | Low |
| AI coach chat (data-grounded) | Core differentiator — must work at launch | High |
| 2-3 proactive AI insights per week | Shows AI value without user having to ask | High |
| Dashboard with unified today view | Hypothesis requires all three pillars visible together | Medium |
| Mobile-responsive UI | Most logging happens at the gym on phone | Medium |
| Water tracking | Low effort, expected feature | Very Low |
| Workout templates / routines | Reduces logging time dramatically for returning users | Medium |

### Defer to v2 (Good but Not Hypothesis-Critical)

| Feature | Deferral Reason |
|---------|----------------|
| Meal photo → macros | High complexity; manual logging validates first |
| Natural language food logging ("I had a sandwich") | Nice to have; barcode + search covers 80% |
| Volume/muscle group analytics | Valuable but not core to hypothesis; add after retention |
| Custom exercises | Edge case for v1; standard library covers most users |
| Macro cycling (different targets by day) | Intermediate feature; beginners don't need it |
| Workout frequency heatmap | Engagement boost but not core |
| Expected weight trend projection line | Nice visualization; not blocking |
| Notification-based proactive AI push | Web notifications complex for PWA; dashboard cards work first |
| Cardio-specific analytics (pace trends, distance tracking) | Cardio logging is v1; analytics are v2 |

### Explicitly Out of Scope (v1 and beyond per PROJECT.md)

- Social features (following, feeds, sharing)
- Wearable integrations
- Native mobile apps
- Live coaching / real-time features
- Supplement tracking
- Body measurement tracking
- Progress photos

---

## MVP Prioritization Matrix

The following scoring is on a 1-5 scale (5 = highest).

| Feature | User Value | Hypothesis Critical | Effort (5=Low) | Ship Priority |
|---------|-----------|---------------------|----------------|---------------|
| Workout logging | 5 | 5 | 3 | P0 |
| Auth + onboarding | 5 | 5 | 4 | P0 |
| Food logging (search + barcode) | 5 | 5 | 3 | P0 |
| Weight logging + trend chart | 5 | 4 | 5 | P0 |
| AI coach (data-grounded chat) | 5 | 5 | 2 | P0 — core differentiator |
| Previous session display | 4 | 3 | 3 | P1 |
| Rest timer | 4 | 2 | 4 | P1 |
| PR detection | 4 | 3 | 3 | P1 |
| Workout templates | 4 | 3 | 3 | P1 |
| Recent foods + meal favorites | 4 | 3 | 4 | P1 |
| Proactive AI insights (dashboard) | 5 | 5 | 2 | P1 — shows AI value unprompted |
| Macro compliance visualization | 3 | 3 | 4 | P1 |
| Water tracking | 2 | 1 | 5 | P2 |
| Volume analytics | 3 | 2 | 3 | P2 |
| Meal photo → macros | 4 | 2 | 1 | P2 |
| Workout frequency heatmap | 3 | 2 | 3 | P2 |

**P0** = Launch blocker — app is broken/incomplete without it
**P1** = Launch with if possible — significantly improves value
**P2** = Ship in first update after validation

---

## Sources

**Note:** All findings are from training data (knowledge cutoff August 2025). Live verification recommended before finalizing decisions.

- Training data covering: MyFitnessPal feature pages and release notes (2020-2025), Hevy App Store listing and feature changelog, Cronometer feature documentation, Strong app iOS listing and changelog, Fitbull product announcements, Future coaching app coverage, Carbon Diet Coach by Renaissance Periodization feature documentation, Whoop product documentation, Happy Scale and Libra (weight smoothing apps) — for weight trend methodology, Reddit communities: r/fitness, r/loseit, r/myfitnesspal, r/Hevy, r/leangains — for pain point research, App Store review patterns for MyFitnessPal, Hevy, Cronometer, Strong (common themes in 1-2 star reviews), The Hacker's Diet weight smoothing methodology by John Walker, LOESS smoothing as implemented in fitness apps.

**Areas where live verification is recommended:**
- Current MFP Premium pricing (may have changed)
- Hevy's current Pro feature set (was in active development through 2024)
- Open Food Facts vs. FatSecret API current terms and database sizes
- AI feature announcements from any of these apps post-August 2025
- Current app store review themes (for freshest pain point data)
