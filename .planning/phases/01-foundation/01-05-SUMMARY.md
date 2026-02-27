---
phase: 01-foundation
plan: 05
subsystem: infra
tags: [vercel, neon, github-actions, drizzle-kit, ci-cd, preview-deployments]

# Dependency graph
requires:
  - phase: 01-01
    provides: Drizzle schema + migrations ready to run via drizzle-kit migrate
provides:
  - vercel.json project configuration for Next.js deployment
  - GitHub Actions workflow for PR Neon branch creation and migration
  - .gitignore protecting secrets from being committed
affects:
  - all subsequent phases (CI/CD pipeline active from this point)

# Tech tracking
tech-stack:
  added:
    - Vercel (production hosting + PR preview environments)
    - Neon Vercel Integration (DATABASE_URL auto-injection per deployment)
    - GitHub Actions (neondatabase/create-branch-action@v5, actions/github-script@v7)
  patterns:
    - Branch-per-PR database isolation via Neon + Vercel integration
    - drizzle-kit migrate runs in CI against PR-specific Neon branch before preview serves traffic
    - concurrency groups prevent parallel migration runs on the same PR

key-files:
  created:
    - vercel.json
    - .github/workflows/preview-migrate.yml
    - .gitignore
    - .planning/phases/01-foundation/01-USER-SETUP.md
  modified: []

key-decisions:
  - "regions: iad1 in vercel.json — matches Neon default US East region to minimise DB latency from serverless functions"
  - "NEON_PROJECT_ID stored as GitHub variable (not secret) per Neon's recommended pattern — it is not sensitive"
  - "DATABASE_URL not set manually in Vercel — injected automatically by Neon Vercel Integration per deployment (production vs preview)"
  - "cancel-in-progress: true on concurrency group prevents stale migration runs when a PR is force-pushed"

patterns-established:
  - "CI gate: migrations always run before preview traffic — drizzle-kit migrate in GitHub Actions before Vercel preview serves"
  - "Secrets never committed — .gitignore excludes .env, .env.local, .env*.local at top-level"

requirements-completed:
  - REQ-NFR-004

# Metrics
duration: 2 min
completed: 2026-02-27
---

# Phase 1 Plan 5: Vercel + Neon CI/CD Pipeline Summary

**Vercel production hosting wired with Neon branch-per-PR isolation via GitHub Actions drizzle-kit migrate workflow — awaiting human dashboard setup to go live**

## Performance

- **Duration:** 2 min (Task 1 automated; plan paused at checkpoint:human-action)
- **Started:** 2026-02-27T09:05:11Z
- **Completed:** 2026-02-27T09:06:22Z (Task 1 only; full plan pending human action)
- **Tasks:** 1 of 3 (paused at checkpoint:human-action)
- **Files modified:** 3 created (vercel.json, .github/workflows/preview-migrate.yml, .gitignore) + 1 planning file

## Accomplishments

- Created `vercel.json` with Next.js framework config and `iad1` region (matches Neon US East for low-latency DB connections from serverless functions)
- Created `.github/workflows/preview-migrate.yml`: creates a Neon branch per PR, runs `drizzle-kit migrate` against it, posts a status comment on the PR — full branch-per-PR isolation with zero manual steps after initial setup
- Created `.gitignore` protecting `.env.local`, `.env*.local`, `.vercel`, `node_modules/`, `.next/` from being committed

## Task Commits

Each task was committed atomically:

1. **Task 1: Create Vercel config and GitHub Actions migration workflow** - `c753f25` (feat)

**Plan metadata:** (pending — will be committed when human-action checkpoint is complete)

## Files Created/Modified

- `vercel.json` — Vercel project configuration: nextjs framework, iad1 region, build/install/dev commands
- `.github/workflows/preview-migrate.yml` — GitHub Actions workflow: triggers on PR open/sync/reopen, creates Neon branch `preview/pr-N`, runs `npx drizzle-kit migrate`, posts result comment
- `.gitignore` — Excludes all secret/generated files from git tracking
- `.planning/phases/01-foundation/01-USER-SETUP.md` — Step-by-step guide for Vercel project creation, Neon integration install, and GitHub secrets setup

## Decisions Made

- `regions: ["iad1"]` in vercel.json matches Neon's default US East region — minimises latency between Vercel serverless functions and the Neon Postgres database
- `NEON_PROJECT_ID` stored as a GitHub Actions variable (not secret) — it is not sensitive data; Neon's own docs recommend this pattern
- `DATABASE_URL` is deliberately NOT set in Vercel manually — the Neon Vercel Integration auto-injects the correct value per deployment (main branch DB for production, PR branch DB for previews)
- `cancel-in-progress: true` on the PR migration concurrency group prevents duplicate/stale migration runs on force pushes

## Deviations from Plan

None — plan executed exactly as written for Task 1. The `.gitignore` file was created fresh (no existing file to update) with all required entries plus additional sensible defaults (*.tsbuildinfo, OS files).

## Issues Encountered

None.

## User Setup Required

**External services require manual configuration.** See [01-USER-SETUP.md](./01-USER-SETUP.md) for:
- Vercel project creation with environment variables (BETTER_AUTH_SECRET, BETTER_AUTH_URL, NEXT_PUBLIC_APP_URL)
- Neon Vercel Integration installation (auto-provisions DATABASE_URL per deployment)
- GitHub repository secrets: NEON_API_KEY (secret), NEON_PROJECT_ID (variable)
- Verification steps for production deployment and PR preview isolation

## Next Phase Readiness

- CI/CD config files are committed and ready — the GitHub Actions workflow will trigger automatically on first PR after human setup is complete
- Production deployment requires human to: create Vercel project, install Neon integration, set environment variables, add GitHub secrets (see 01-USER-SETUP.md)
- After human setup: Phase 1 success criterion #5 will be satisfied ("Vercel deployment is live with preview deploys working on PRs and database branch isolated per PR")
- No blockers for subsequent plans (Plans 02-04 can proceed in parallel; this plan's CI/CD pipeline activates once setup is complete)

---
*Phase: 01-foundation*
*Completed: 2026-02-27*

## Self-Check: PASSED

- `vercel.json` exists: FOUND
- `.github/workflows/preview-migrate.yml` exists: FOUND
- `.gitignore` exists: FOUND
- Task 1 commit `c753f25` exists: FOUND
