# Technology Stack: FitTrack AI

**Project:** FitTrack AI — Multi-user fitness/nutrition/AI coaching webapp
**Researched:** 2026-02-26
**Overall Confidence:** HIGH (core framework/auth/DB), MEDIUM (food DB, charting), HIGH (AI integration)

---

## Recommended Stack — Quick Reference

| Layer | Technology | Version | Why |
|-------|-----------|---------|-----|
| Framework | Next.js (App Router) | 15.3+ | Full-stack, SSR, file-based routing, server actions |
| Language | TypeScript | 5.x | Type safety across full stack |
| Styling | Tailwind CSS | 4.x | Co-located, utility-first, rapid prototyping |
| Database | PostgreSQL (via Neon) | 17 | Relational, JSON support, free serverless tier |
| ORM | Drizzle ORM | 0.38+ | Lightweight, SQL-like, edge-compatible, no codegen overhead |
| Auth | Better Auth | 1.x | Self-hosted, session DB, multi-tenant, no MAU limits |
| AI SDK | Vercel AI SDK + @anthropic-ai/sdk | 4.x + 0.37+ | Streaming, tool use, vision, unified abstraction |
| AI Model | Claude 3.5 Sonnet (vision) | claude-3-5-sonnet | Best vision/text ratio for meal parsing + coaching |
| Food DB | USDA FoodData Central (primary) + Open Food Facts (secondary) | — | Free, comprehensive, no licensing headaches |
| File Storage | Cloudflare R2 | — | S3-compatible, free egress, generous free tier |
| Hosting | Vercel (app) + Neon (DB) | — | Best Next.js DX, preview deploys, global edge |
| Charting | Recharts | 2.x | React-native, composable, SSR-safe, well-maintained |

---

## 1. Frontend Framework

### Decision: Next.js 15 App Router + React 19

**Confirmed version:** Next.js 15.3 (April 2025), docs at 16.1.6 as of 2026-02-24. Stable production-ready.

**Why Next.js wins for FitTrack AI:**

A fitness app has mixed rendering needs. Dashboard pages with charts and workout logs should be dynamic (user-specific data). The marketing/landing page can be static. Exercise library or food search results can be cached. No SPA-only framework handles this spectrum as elegantly as Next.js App Router.

Specifically for FitTrack AI:
- **Server Components** render workout history and nutrition summaries without shipping data-fetching logic to the browser. Reduces bundle size and improves LCP.
- **Server Actions** handle form submissions (log a workout, log a meal) without writing separate API endpoints. The food logging form POSTs directly to a server action that writes to PostgreSQL.
- **Route Handlers** (`app/api/`) handle webhook receivers, streaming AI responses, and file upload endpoints that need more control.
- **Streaming** is native to App Router — the AI coaching chat streams token-by-token using ReadableStream, and Next.js handles this without extra configuration.
- **Turbopack dev** (stable since 15.0) gives 76%+ faster local server startup — a real daily win during development.

**Rejected alternatives:**

| Alternative | Why Rejected |
|-------------|-------------|
| Remix | Fewer AI SDK integrations, smaller ecosystem, Vercel AI SDK is Next.js-first |
| Vite + React SPA | No SSR = worse SEO for public pages, no server actions (need full separate backend), more infrastructure to manage |
| SvelteKit | Smaller ecosystem, AI tooling less mature, team familiarity lower |
| Nuxt (Vue) | Vue ecosystem; React dominates fitness/health SaaS starter kits and AI tooling |

**Use App Router, not Pages Router.** Pages Router is in maintenance mode. All new Next.js features (Server Actions, Server Components, streaming metadata, `"use cache"`) are App Router only.

**TypeScript:** Mandatory. Next.js ships with first-class TS support including typed route params (`RouteContext<'/users/[id]'>`). The `next.config.ts` file is now natively supported.

---

## 2. Backend / API Architecture

### Decision: Next.js Route Handlers + Server Actions (monorepo, no separate backend)

**Pattern:** Use Next.js as the full-stack framework. Do NOT create a separate FastAPI or Express backend for v1.

**Rationale:**

The two backend primitives in Next.js App Router cover all FitTrack AI needs:

| Primitive | When to Use in FitTrack AI |
|-----------|---------------------------|
| **Server Actions** | Mutating operations: log workout set, log meal, update weight, save AI coaching preferences. Called directly from React components. No fetch() needed. |
| **Route Handlers** (`app/api/route.ts`) | Stateless endpoints: streaming AI chat, file upload (meal photos → R2), food search proxy, webhooks (future billing). |

**When to reconsider a separate backend:**
- If you add a native mobile app (iOS/Android) in v2 that needs REST/GraphQL — then extract to standalone FastAPI or Hono
- If ML model training or heavy compute jobs are needed (e.g., custom food recognition) — then add a Python sidecar service
- For v1 web-only: the monorepo wins on DX, deployment simplicity, and cost

**API validation:** Use Zod for all Route Handler and Server Action inputs. Next.js docs explicitly recommend this pattern and it creates a shared schema between client and server.

**Rejected: tRPC.** Adds complexity without benefit when Server Actions cover mutations. Valid choice for teams with strong TypeScript RPC preferences, but overkill for a solo or small team.

---

## 3. Database

### Decision: PostgreSQL on Neon (serverless)

**Why PostgreSQL:**
- Fitness data is relational: users → workouts → sets, users → meals → meal_items → foods. JOINs are frequent and performant.
- JSON support for flexible exercise metadata (e.g., custom workout templates stored as JSONB).
- Full-text search for food database lookup (`tsvector`/`tsquery`) — essential for the food search feature.
- Mature ecosystem, excellent Drizzle and Prisma support.
- pgvector extension available if future AI features need vector embeddings (food embeddings, workout similarity).

**Why Neon (not Supabase, not RDS):**
- **Serverless branching:** Create a branch per PR — eliminates database migration testing risk. Each developer gets their own database branch.
- **Connection pooling built-in** via PgBouncer (critical for serverless/edge deployments where connection limits are a real problem).
- **Free tier:** 0.5 GiB storage, 1 project, unlimited branches — sufficient for development and early users.
- **Cold start:** Neon's serverless scaling handles traffic spikes without pre-warming.
- **Direct PostgreSQL:** unlike Supabase, you're not locked into Supabase's client libraries. Use any standard PostgreSQL driver.

**Why not Supabase for database:**
Supabase bundles auth + database + storage + realtime. For FitTrack AI, we're choosing better-specialized tools for each layer (Better Auth for auth, R2 for storage). Using Supabase just for the database means paying for features you don't use and being nudged toward their client SDK everywhere. Neon is a purer PostgreSQL-as-a-service.

**Why not PlanetScale/MySQL:**
PostgreSQL's full-text search, JSONB, and pgvector make it strongly superior for this use case. MySQL is a downgrade.

**Why not SQLite + Turso:**
Fine for indie tools, but multi-user fitness SaaS with food database queries at scale needs PostgreSQL's optimizer. Edge replication adds complexity that isn't warranted at v1 scale.

---

## 4. ORM

### Decision: Drizzle ORM

**Why Drizzle over Prisma:**

| Criterion | Drizzle | Prisma |
|-----------|---------|--------|
| Bundle size | ~40KB | ~8MB+ (includes binary engine) |
| Cold start | Fast (no engine spin-up) | Slow on serverless (100-500ms cold start) |
| SQL control | SQL-like API, escape hatch easy | Abstracted, complex raw queries |
| Edge runtime | Yes (compatible with Neon's HTTP driver) | Requires Prisma Accelerate proxy for edge |
| Type safety | Excellent, schema-inferred | Excellent |
| Migrations | Drizzle Kit (plain SQL files) | Prisma Migrate (custom DSL) |
| Learning curve | Moderate (SQL knowledge helps) | Lower (more magical) |

**The decisive factor:** Prisma's binary engine causes cold start penalties on serverless platforms (Vercel Functions). With FitTrack AI deployed on Vercel, every food search or AI coaching request that hits a cold function pays this tax. Drizzle has no engine — it's pure JavaScript that compiles to SQL.

**Drizzle with Neon:** Use `@neondatabase/serverless` driver with Drizzle's Neon adapter for HTTP-based connections from edge/serverless. This is the officially recommended combination.

```typescript
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';

const sql = neon(process.env.DATABASE_URL!);
export const db = drizzle(sql);
```

**Schema definition example for FitTrack AI:**
```typescript
// schema.ts
import { pgTable, serial, text, integer, decimal, timestamp, uuid } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const workouts = pgTable('workouts', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').references(() => users.id).notNull(),
  name: text('name').notNull(),
  date: timestamp('date').notNull(),
});

export const workoutSets = pgTable('workout_sets', {
  id: serial('id').primaryKey(),
  workoutId: integer('workout_id').references(() => workouts.id),
  exercise: text('exercise').notNull(),
  reps: integer('reps'),
  weight: decimal('weight', { precision: 6, scale: 2 }),
  durationSeconds: integer('duration_seconds'), // for cardio
  distanceMeters: decimal('distance_meters', { precision: 8, scale: 2 }),
});
```

**Migrations:** Use `drizzle-kit generate` to produce plain SQL migration files. Commit these to version control. Apply via `drizzle-kit migrate` in CI. This is auditable and reversible.

---

## 5. Authentication

### Decision: Better Auth

**Context of the choice:** The Next.js docs (confirmed, 2026-02-24) list: Auth0, Better Auth, Clerk, Descope, Kinde, Logto, NextAuth.js, Ory, Stack Auth, Supabase, Stytch, WorkOS. All are officially supported patterns.

**Why Better Auth:**

Better Auth is a self-hosted, open-source auth library that stores sessions in your own database. It launched in 2024 and has rapidly become the community-preferred alternative to NextAuth v4 for new Next.js projects.

| Criterion | Better Auth | Clerk | NextAuth v5 (Auth.js) | Supabase Auth |
|-----------|-------------|-------|-----------------------|---------------|
| Hosting | Self-hosted | Cloud SaaS | Self-hosted | Cloud SaaS |
| MAU limits | None (your DB) | 10,000 free, then paid | None (your DB) | 50,000 free MAU |
| Cost at scale | ~$0 (your DB costs) | $0.02/MAU over limit | ~$0 | Predictable |
| Setup complexity | Medium | Low | Medium | Low |
| Multi-tenancy | Plugin available | Built-in | Manual | Limited |
| MFA | Built-in | Built-in | Manual | Built-in |
| Social login | Built-in | Built-in | Built-in | Built-in |
| Next.js App Router | Full support | Full support | Full support (v5) | Full support |
| Session storage | PostgreSQL (your DB) | Clerk's servers | JWT or DB | Supabase DB |
| Data ownership | Full | No | Full | Partial |

**Reasoning for Better Auth over alternatives:**

- **Over Clerk:** Clerk's free tier (10K MAU) is generous for early stage, but at $0.02/MAU it becomes expensive fast. A fitness app with 5,000 active users costs $100/month just for auth. Better Auth costs zero (sessions in your PostgreSQL).
- **Over NextAuth v5 (Auth.js):** NextAuth v5 remains in beta as of early 2026 and the upgrade path from v4 was rocky. Better Auth has cleaner TypeScript types, a more coherent plugin system, and active development momentum.
- **Over Supabase Auth:** Avoids Supabase coupling; we're already using Neon + Drizzle, and mixing in a Supabase auth client creates friction.
- **Data ownership matters:** Health and fitness data is sensitive. Keeping sessions in your own PostgreSQL database means you control all user data, which simplifies GDPR/HIPAA-adjacent compliance posture.

**When to choose Clerk instead:**
If you want zero auth infrastructure maintenance and have budget, Clerk's DX is genuinely excellent. The prebuilt `<SignIn />` and `<UserProfile />` components save days of work. Choose Clerk if your team is small and velocity is the top priority.

**Better Auth setup with Next.js:**
```typescript
// lib/auth.ts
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

---

## 6. AI Integration

### Decision: Vercel AI SDK 4.x with Anthropic Claude 3.5 Sonnet

**Primary AI use cases in FitTrack AI:**
1. Meal photo parsing (vision) — user photographs a meal, Claude identifies foods and estimates portions
2. AI coaching chat — personalized workout/nutrition advice based on logged data
3. Workout plan generation — generate structured plans from user goals

**Why Anthropic Claude:**
- Claude 3.5 Sonnet has the best combined vision accuracy + text quality of any model in the market as of early 2026. It specifically excels at structured output extraction — ideal for parsing meal photos into `{ food: string, amount: number, unit: string }[]` format.
- Claude's extended context window (200K tokens for Sonnet) allows sending a user's full workout and nutrition history as context for coaching responses without chunking.
- The `@anthropic-ai/sdk` TypeScript package is first-class and actively maintained.

**Why the Vercel AI SDK as the abstraction layer:**

The Vercel AI SDK (`ai` package, v4.x) provides:
- Unified streaming interface across providers (Anthropic, OpenAI, Google Gemini) — swap models without rewriting call sites
- `streamText()`, `generateText()`, `generateObject()` primitives that handle streaming, tool calling, and structured output uniformly
- `@ai-sdk/anthropic` provider is official and well-tested
- Native Next.js integration: streaming responses work directly in Route Handlers
- React hooks (`useChat`, `useCompletion`) for client-side chat UI

**Model selection:**
```typescript
import { anthropic } from '@ai-sdk/anthropic';
import { generateObject, streamText } from 'ai';
import { z } from 'zod';

// Meal photo parsing — structured extraction
const mealSchema = z.object({
  foods: z.array(z.object({
    name: z.string(),
    estimatedGrams: z.number(),
    confidence: z.enum(['high', 'medium', 'low']),
  })),
  totalCaloriesEstimate: z.number().optional(),
});

export async function parseMealPhoto(imageBase64: string) {
  const result = await generateObject({
    model: anthropic('claude-3-5-sonnet-20241022'),
    schema: mealSchema,
    messages: [{
      role: 'user',
      content: [
        { type: 'image', image: imageBase64, mimeType: 'image/jpeg' },
        { type: 'text', text: 'Identify all foods in this meal photo and estimate gram weights.' },
      ],
    }],
  });
  return result.object;
}

// AI coaching — streaming chat
export async function POST(req: Request) {
  const { messages, userContext } = await req.json();

  const result = await streamText({
    model: anthropic('claude-3-5-sonnet-20241022'),
    system: `You are a personal fitness and nutrition coach.
             User context: ${JSON.stringify(userContext)}`,
    messages,
  });

  return result.toDataStreamResponse();
}
```

**Abstraction pattern — provider-agnostic design:**
```typescript
// lib/ai/models.ts — single source of truth for model selection
export const models = {
  vision: anthropic('claude-3-5-sonnet-20241022'),
  coaching: anthropic('claude-3-5-sonnet-20241022'),
  // Future: swap to claude-4-opus when it releases
} as const;
```

This pattern means you change model versions in one file, not scattered across the codebase.

**Image handling flow for meal photos:**
1. User uploads photo → Next.js Route Handler receives multipart/form-data
2. Image stored to Cloudflare R2 (for persistence/display)
3. Image fetched from R2 and base64-encoded (or sent as URL if public)
4. Claude vision API call with image + extraction prompt
5. Structured JSON output mapped to food database entries
6. User reviews/confirms entries before they're saved to nutrition log

**Token cost estimate:** Claude 3.5 Sonnet at $3/$15 per million tokens (input/output as of training knowledge — verify current pricing). A meal photo parse: ~2K input tokens (image), ~200 output tokens. A coaching chat: ~4K tokens per turn with full context. Budget ~$0.01-0.05 per AI interaction.

---

## 7. Food Database

### Decision: USDA FoodData Central (primary) + Open Food Facts (secondary)

**The landscape:**

| Source | Size | License | Quality | Cost | Barcodes |
|--------|------|---------|---------|------|---------|
| USDA FoodData Central | ~800K foods | Public domain | HIGH (government) | Free | Partial |
| Open Food Facts | 3M+ products | CC BY-SA 4.0 | MEDIUM (crowdsourced) | Free | YES |
| FatSecret API | 1M+ | Commercial | MEDIUM-HIGH | Freemium ($) | YES |
| Nutritionix API | 800K+ | Commercial | HIGH | Paid | YES |
| Edamam | 900K | Commercial | HIGH | Paid | YES |

**Why USDA FoodData Central as primary:**
- **Free, forever, no rate limits for registered API keys:** The USDA FoodData Central API is a US government data service. Free API key, no meaningful rate limits for normal app usage.
- **Covers foundation foods, branded foods, SR Legacy, and FNDDS** — the branded foods database includes many packaged goods.
- **High nutritional accuracy:** Government-backed lab analyses, not user-submitted estimates.
- **No licensing friction:** Public domain. No attribution requirements, no "ODBL viral licensing" concerns (unlike Open Food Facts which requires attribution and share-alike for derivatives).
- **Full macros + micros:** Calories, protein, carbs, fat, fiber, vitamins, minerals — complete nutritional profiles.

**Why Open Food Facts as secondary (barcode scanning):**
- When a user scans a barcode (future feature), Open Food Facts has 3M+ products with barcodes — far more than USDA.
- CC BY-SA 4.0 requires attribution ("Data from Open Food Facts, licensed CC BY-SA 4.0"). This is manageable — add it to your app's data sources page.
- Use it only for product lookup by barcode, not as the primary search database.

**Why not FatSecret/Nutritionix/Edamam:**
All require paid API plans for production use. FatSecret's free tier is throttled. For a v1 product, USDA + Open Food Facts eliminates this cost entirely. Revisit at scale if users demand better branded food coverage.

**Database strategy — local copy vs. API calls:**
For performance, **import USDA Foundation Foods and SR Legacy (~100K records) into your own PostgreSQL database** using the USDA bulk download (free, available as JSON). Enable full-text search with `pg_trgm` or `tsvector`. This gives you:
- Sub-100ms food search response times (vs. 200-800ms USDA API)
- No external API dependency for core food lookup
- PostgreSQL's `tsvector` handles fuzzy search ("chiken brst" → "chicken breast")

Reserve the USDA API for on-demand lookup of branded foods (2M+ records are too large to self-host in v1).

```sql
-- Add full-text search index to foods table
ALTER TABLE foods ADD COLUMN search_vector tsvector
  GENERATED ALWAYS AS (to_tsvector('english', name || ' ' || coalesce(brand, ''))) STORED;

CREATE INDEX foods_search_idx ON foods USING GIN(search_vector);

-- Query
SELECT * FROM foods
WHERE search_vector @@ plainto_tsquery('english', 'chicken breast')
ORDER BY ts_rank(search_vector, plainto_tsquery('english', 'chicken breast')) DESC
LIMIT 20;
```

---

## 8. File Storage

### Decision: Cloudflare R2

**Use case:** Meal photos uploaded by users for AI parsing and display in the nutrition log.

| Provider | Free Tier | Egress Cost | S3 Compatible | Next.js Integration |
|----------|-----------|-------------|---------------|---------------------|
| Cloudflare R2 | 10GB storage, 1M Class A ops/month | **Free egress** | Yes | Via AWS SDK S3 client |
| AWS S3 | 5GB/12 months (then paid) | $0.09/GB | Native | Via AWS SDK |
| Vercel Blob | 512MB free, then $0.023/GB | Included | No (proprietary) | First-class (`@vercel/blob`) |
| Backblaze B2 | 10GB free | Free to CDN partners | Yes | Via AWS SDK |

**Why Cloudflare R2:**
- **Zero egress fees** — every time a meal photo is displayed to the user, that's egress. S3 charges $0.09/GB for egress. A fitness app where users view their meal history regularly will accumulate meaningful egress costs. R2 eliminates this.
- **S3-compatible:** Use the standard `@aws-sdk/client-s3` package. No vendor lock-in.
- **Global CDN via R2 Public Buckets:** Enable public access and get Cloudflare's global CDN for meal photo delivery with zero additional configuration.
- **Free tier is generous:** 10GB storage + 1M write operations/month covers the early user base.

**Why not Vercel Blob:**
Vercel Blob's proprietary API (`put()`, `list()`) creates lock-in. R2's S3 compatibility means you can switch to AWS S3 or Backblaze with a connection string change.

**Implementation pattern:**
```typescript
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

export async function uploadMealPhoto(userId: string, file: File) {
  const key = `meal-photos/${userId}/${Date.now()}-${file.name}`;
  await r2.send(new PutObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME!,
    Key: key,
    Body: Buffer.from(await file.arrayBuffer()),
    ContentType: file.type,
  }));
  return `${process.env.R2_PUBLIC_URL}/${key}`;
}
```

**Security:** Use presigned URLs with short expiry (15 minutes) for uploads. Keep bucket access private; serve photos through Cloudflare's CDN with signed URL access, or make bucket public if meal photos don't require privacy. For a personal fitness app, public photo URLs are acceptable (users know their photos are cloud-stored). For stricter privacy, use signed URLs on read.

---

## 9. Hosting and Deployment

### Decision: Vercel (application) + Neon (database)

**Vercel for Next.js:**

Vercel is the canonical host for Next.js. It was built by the same team and provides:
- **Zero-config deployments:** `git push` → live in 30 seconds
- **Preview deployments:** Every PR gets its own preview URL (pair with Neon database branching for full-stack previews)
- **Edge Network:** Static assets and ISR pages served from Cloudflare-like global CDN
- **Vercel Functions:** Serverless functions for API routes, auto-scaled, 50MB bundle limit
- **Analytics and observability:** Speed Insights, Web Analytics included

**Pricing reality:**
- **Hobby (free):** Unlimited projects, 100GB bandwidth, 6K function invocations/day. Suitable for development and very early users. **No commercial use allowed on Hobby.**
- **Pro ($20/month):** Required for commercial use. 1TB bandwidth, 1M function invocations/month, 10 team members, 600 build minutes/month.
- For FitTrack AI as a real product: Pro plan from day one. $20/month is negligible.

**Alternatives evaluation:**

| Platform | Cost | Next.js Support | DX | Cold Starts | When to Choose |
|----------|------|-----------------|-----|-------------|----------------|
| **Vercel** | $20/mo Pro | Native | Excellent | ~200ms | Default choice for Next.js |
| **Railway** | $5/mo + usage | Good (Docker) | Good | Near-zero (persistent) | Need long-running processes (WebSockets, cron jobs) |
| **Render** | $7/mo + | Good (Docker) | Good | ~1-2s (free), paid eliminates | Budget option, less DX polish |
| **Fly.io** | Pay-per-use | Good (Docker) | Good | Low (persistent VMs) | Need persistent connections, heavy compute |
| **Self-host (VPS)** | $6-20/mo | Full | Low | Near-zero | Full control, budget-constrained |

**When Railway is better than Vercel for FitTrack AI:**
- If you add a background job processor (BullMQ, pg-boss) for async AI processing queues — Vercel serverless functions have a 60-second timeout; Railway/Fly runs persistent Node.js processes
- If you want to run a pgBouncer connection pooler yourself rather than relying on Neon's built-in
- If cost becomes a concern at scale (Railway's pricing is more predictable for compute-heavy apps)

**Recommendation:** Start on Vercel Pro. Add Railway as a companion service only if you need background job workers (likely Phase 2+).

**CI/CD:** Vercel handles deployment automatically from GitHub. GitHub Actions for linting and testing before merge. Database migrations run via a one-shot migration step in CI (`drizzle-kit migrate`).

---

## 10. Charting and Visualization

### Decision: Recharts 2.x

**Charts needed in FitTrack AI:**
- Weight trend over time (line chart with moving average)
- Workout volume per muscle group (bar chart)
- Macro breakdown by day/week (stacked bar or pie)
- Calorie intake vs. goal (area chart with reference line)
- Personal records (e.g., 1RM progression on squat) (line chart)
- Body measurement trends (multi-line chart)

**Options evaluated:**

| Library | Bundle Size | React 19 | Responsiveness | Customization | Maintenance | DX |
|---------|-------------|-----------|----------------|---------------|-------------|-----|
| **Recharts** | ~280KB | Yes | Built-in | High | Active | Good |
| **Chart.js + react-chartjs-2** | ~200KB | Yes | Manual | Medium | Active | Fair |
| **Tremor** | ~100KB (charts only) | Yes | Built-in | Low | Active | Excellent |
| **Victory** | ~350KB | Yes | Built-in | High | Slow | Good |
| **Nivo** | ~500KB+ | Yes | Built-in | Excellent | Active | Complex |
| **Observable Plot** | ~150KB | Manual | Manual | High | Active | D3-like |

**Why Recharts:**
- **React-native:** Renders as SVG via React components. No imperative canvas manipulation. SSR-safe (renders on server with `<Suspense>` boundary, hydrates on client).
- **Composable API:** `<ComposedChart>` lets you layer `<Line>`, `<Bar>`, and `<Area>` in one chart — useful for "calories vs. goal" views.
- **CustomShape and CustomTooltip:** Full control over appearance without fighting the library.
- **Active maintenance:** Regular releases, React 19 compatibility confirmed.
- **ResponsiveContainer:** Automatic resize handling without manual ResizeObserver code.

**Why not Tremor:**
Tremor's chart components are beautiful defaults but have limited customization. FitTrack AI needs branded colors, custom tooltips with workout notes, and reference lines for calorie goals — all of which require fighting Tremor's abstractions. Better as a component library for UI (cards, badges) than for charts.

**Why not Chart.js:**
Canvas-based. Not SSR-safe without workarounds. Less idiomatic in React — you imperative-mutate a chart ref rather than declaring props.

**SSR pattern for Recharts in Next.js App Router:**
```typescript
// Use dynamic import to avoid SSR issues with window-dependent code
import dynamic from 'next/dynamic';

const WeightChart = dynamic(() => import('@/components/charts/WeightChart'), {
  ssr: false,
  loading: () => <ChartSkeleton />,
});
```

---

## Full Stack Dependency List

### Runtime Dependencies

```bash
npm install next react react-dom typescript

# Database
npm install drizzle-orm @neondatabase/serverless

# Auth
npm install better-auth

# AI
npm install ai @ai-sdk/anthropic @anthropic-ai/sdk

# File storage
npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner

# Validation
npm install zod

# Charting
npm install recharts

# Utilities
npm install clsx tailwind-merge date-fns
```

### Dev Dependencies

```bash
npm install -D \
  drizzle-kit \
  @types/node \
  @types/react \
  @types/react-dom \
  tailwindcss \
  postcss \
  autoprefixer \
  eslint \
  eslint-config-next \
  @typescript-eslint/parser \
  @typescript-eslint/eslint-plugin \
  prettier \
  prettier-plugin-tailwindcss
```

---

## Environment Variables

```bash
# Database (Neon)
DATABASE_URL=postgresql://user:password@ep-xxx.us-east-1.aws.neon.tech/fittrack?sslmode=require

# Auth (Better Auth)
BETTER_AUTH_SECRET=<32-char-random-string>
BETTER_AUTH_URL=https://fittrack.app

# OAuth providers (Google)
GOOGLE_CLIENT_ID=xxx
GOOGLE_CLIENT_SECRET=xxx

# AI (Anthropic)
ANTHROPIC_API_KEY=sk-ant-xxx

# File Storage (Cloudflare R2)
R2_ACCOUNT_ID=xxx
R2_ACCESS_KEY_ID=xxx
R2_SECRET_ACCESS_KEY=xxx
R2_BUCKET_NAME=fittrack-media
R2_PUBLIC_URL=https://media.fittrack.app

# Food APIs
USDA_API_KEY=xxx  # Free from api.nal.usda.gov
```

---

## Alternatives Considered — Summary

| Category | Recommended | Rejected | Rejection Reason |
|----------|-------------|----------|-----------------|
| Framework | Next.js 15 (App Router) | Remix, Vite+React, SvelteKit | Ecosystem depth, AI SDK integration, SSR/RSC |
| Backend | Next.js Route Handlers | FastAPI, Express (separate) | Unnecessary complexity for web-first v1 |
| Database | PostgreSQL (Neon) | Supabase DB, PlanetScale, SQLite | Relational fit, branching, no auth coupling |
| ORM | Drizzle ORM | Prisma | Cold start penalty, bundle size on serverless |
| Auth | Better Auth | Clerk, NextAuth v5, Supabase Auth | Cost at scale, data ownership, DB sessions |
| AI | Claude 3.5 Sonnet + Vercel AI SDK | Direct OpenAI, Gemini | Vision quality for meal parsing, abstraction |
| Food DB | USDA FDC + Open Food Facts | FatSecret, Nutritionix, Edamam | Cost (free vs. paid), quality sufficient |
| Storage | Cloudflare R2 | AWS S3, Vercel Blob | Zero egress, S3 compatible, generous free |
| Hosting | Vercel + Neon | Railway, Render, Fly.io | DX, Next.js native, preview deploys |
| Charting | Recharts | Chart.js, Tremor, Nivo | React-native, SSR-safe, customizable |

---

## Confidence Assessment

| Area | Confidence | Evidence Source |
|------|------------|----------------|
| Next.js 15 App Router | HIGH | Official nextjs.org docs, version 16.1.6, 2026-02-24 |
| Next.js version (15.3) | HIGH | Official blog post, April 2025 |
| Route Handlers API | HIGH | Official nextjs.org docs, confirmed 2026-02-24 |
| Auth recommendations | HIGH | Official nextjs.org/docs/app/guides/authentication, 2026-02-24 |
| Drizzle vs Prisma tradeoffs | MEDIUM | Training knowledge, community consensus through Aug 2025 |
| Better Auth maturity | MEDIUM | Training knowledge; verify current version and stability |
| Neon DB features | MEDIUM | Training knowledge; verify current free tier limits |
| Claude vision capability | HIGH | Anthropic documentation, within training knowledge |
| USDA FoodData Central API | HIGH | Public government service, well-documented |
| Open Food Facts licensing | HIGH | CC BY-SA 4.0 is well-established |
| Cloudflare R2 pricing | MEDIUM | Verify current free tier limits at cloudflare.com/r2 |
| Vercel pricing | MEDIUM | Verify current Pro plan pricing at vercel.com/pricing |
| Recharts React 19 compat | MEDIUM | Training knowledge through Aug 2025; verify latest release |

---

## Sources

- Next.js official documentation: https://nextjs.org/docs (version 16.1.6, retrieved 2026-02-24)
- Next.js 15.3 release blog: https://nextjs.org/blog/next-15-3 (April 9, 2025)
- Next.js 15.2 release blog: https://nextjs.org/blog/next-15-2 (February 26, 2025)
- Next.js 15.0 release blog: https://nextjs.org/blog/next-15 (October 21, 2024)
- Next.js Authentication guide: https://nextjs.org/docs/app/guides/authentication (2026-02-24)
- Next.js Route Handlers reference: https://nextjs.org/docs/app/api-reference/file-conventions/route (2026-02-24)
- Next.js Deployment guide: https://nextjs.org/docs/app/getting-started/deploying (2026-02-24)
- USDA FoodData Central: https://fdc.nal.usda.gov/ (government service)
- Open Food Facts: https://world.openfoodfacts.org/data (CC BY-SA 4.0)
- Anthropic Claude API: https://docs.anthropic.com (training knowledge, Aug 2025)
- Vercel AI SDK: https://sdk.vercel.ai (training knowledge, Aug 2025)
- Drizzle ORM: https://orm.drizzle.team (training knowledge, Aug 2025)
- Recharts: https://recharts.org (training knowledge, Aug 2025)
- Cloudflare R2: https://developers.cloudflare.com/r2 (training knowledge, Aug 2025)
