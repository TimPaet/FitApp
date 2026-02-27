# Phase 1: User Setup Required

**Generated:** 2026-02-27
**Phase:** 01-foundation
**Status:** Incomplete

Complete these items to connect the project to Vercel and Neon for production hosting and PR preview environments with branch-per-PR database isolation. Claude created all the config files; these steps require human access to external dashboards.

## Service: Vercel

**Why:** Production hosting and PR preview environments.

### Environment Variables (set in Vercel Dashboard)

| Status | Variable | Source | Notes |
|--------|----------|--------|-------|
| [ ] | `BETTER_AUTH_SECRET` | Run `openssl rand -base64 32` locally and paste the output | Set in Vercel Dashboard -> Project -> Settings -> Environment Variables |
| [ ] | `BETTER_AUTH_URL` | Your Vercel deployment URL (e.g. `https://fittrack-ai.vercel.app`) | Set in Vercel Dashboard -> Project -> Settings -> Environment Variables |
| [ ] | `NEXT_PUBLIC_APP_URL` | Same value as `BETTER_AUTH_URL` | Set in Vercel Dashboard -> Project -> Settings -> Environment Variables |
| - | `DATABASE_URL` | **Do NOT set manually** | Auto-injected by Neon Vercel Integration per deployment |

### Account Setup

- [ ] **Create Vercel project**
  - URL: https://vercel.com/new
  - Import your GitHub repository
  - Vercel auto-detects Next.js — accept all defaults
  - Before deploying: add `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL` (see above)
  - Click Deploy

### Dashboard Configuration

- [ ] **Install Neon Vercel Integration**
  - Location: Vercel Dashboard -> your project -> Integrations -> Browse Marketplace
  - Search for "Neon" -> Add Integration
  - Connect to your existing Neon project (the one with the Phase 1 schema)
  - The integration automatically sets `DATABASE_URL` per deployment:
    - Production deployments -> main Neon branch
    - Preview deployments -> Neon branch matching PR number

---

## Service: Neon

**Why:** Branch-per-PR database isolation for preview environments.

### Environment Variables (set as GitHub repository secrets/variables)

| Status | Variable | Source | Add to |
|--------|----------|--------|--------|
| [ ] | `NEON_API_KEY` | Neon Dashboard -> Account Settings -> API Keys -> Create key | GitHub repository **secret** |
| [ ] | `NEON_PROJECT_ID` | Neon Dashboard -> your project -> Settings -> General -> Project ID | GitHub repository **variable** (not secret) |

### Dashboard Configuration

- [ ] **Add NEON_API_KEY as GitHub repository secret**
  - Location: GitHub -> your repo -> Settings -> Secrets and variables -> Actions -> Secrets -> New repository secret
  - Name: `NEON_API_KEY`
  - Value: Key from Neon Dashboard -> Account Settings -> API Keys

- [ ] **Add NEON_PROJECT_ID as GitHub repository variable**
  - Location: GitHub -> your repo -> Settings -> Secrets and variables -> Actions -> Variables -> New repository variable
  - Name: `NEON_PROJECT_ID`
  - Value: Project ID from Neon Dashboard -> your project -> Settings -> General

---

## Verification

After completing all setup steps, verify with this sequence:

**Step 1: Verify production deployment**
- Visit `https://your-project.vercel.app/login` — should load without errors
- Visit `https://your-project.vercel.app/register` — should load the register page
- Visit `https://your-project.vercel.app/dashboard` (without login) — should redirect to `/login`

**Step 2: Test PR preview isolation**
```bash
# Create a test branch with a trivial change
git checkout -b test/ci-check
# Make any minor change
git commit -am "test: verify CI pipeline"
git push origin test/ci-check
```
Open a PR on GitHub. Within 2-3 minutes you should see:
- GitHub Actions workflow starts ("Preview DB Migration")
- Neon branch `preview/pr-N` appears in Neon Dashboard -> Branches
- Vercel preview deployment URL appears on the PR
- GitHub Actions bot comments "Database migration — ran successfully" on the PR

**Step 3: Verify build log**
- Vercel Dashboard -> Deployments -> latest -> View build logs
- Search for "error" — should return 0 TypeScript errors

---

**Once all items complete:** Mark status as "Complete" at top of file, then return to the plan execution with "approved".
