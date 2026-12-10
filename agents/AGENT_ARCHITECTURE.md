# Rango — Multi-Agent Conveyor Belt (`Esteira de Desenvolvimento`)

This architecture lets any AI harness (Antigravity, Claude Code, Cursor, Codex, etc.) advance **Rango** step by step with **minimal token consumption**.

## 1. Token-Budget Rules (Mandatory)
1. **State-First Boot**: Read `agents/STATE.md` (~90 lines) instead of scanning directories.
2. **Surgical Task Lookup**: Grep/read ONLY the target `T-XXX` block in `agents/ROADMAP.md`.
3. **1-Guide Rule**: Load at most ONE reference doc (`APP_ARCHITECTURE.md`, `BEST_PRACTICES.md`, `CODE_REVIEW_AND_TESTS.md`, or `DEPLOYMENT.md`) per subtask.
4. **Scoped Commands**: Run targeted workspace tests (`npm.cmd test --workspace=shared`) before running full monorepo checks at handoff.
5. **Bounded Memory**: Never append logs to `agents/STATE.md`. Overwrite `agents/STATE.md` in-place keeping it **<= 120 lines**.

## 2. Conveyor Belt Pipeline (6 Specialized Agents)

```
[1. Orchestrator] -> [2. DB/Supabase] -> [3. Backend NestJS] -> [4. UI/App/Web+BKO] -> [5. QA & Review] -> [6. DevOps & Scribe]
```

| Stage | Agent Role | Owns | Reads Only | Gate Before Handoff |
|---|---|---|---|---|
| **1** | **Orchestrator / Triage** | Task selection, acceptance criteria, dependency order | `agents/STATE.md`, active `T-XXX` in `ROADMAP.md` | Clear task brief & file targets |
| **2** | **Database & Supabase** | `supabase/migrations/`, `seed.sql`, RLS, RPCs, indexes | `APP_ARCHITECTURE.md`, `BEST_PRACTICES.md` | Zero `get_issues` critical/warning alerts |
| **3** | **Backend NestJS** | `shared/`, `backend/` (NestJS modules, DTOs, AI adapter) | `APP_ARCHITECTURE.md`, `shared/src/` | `typecheck` + unit tests pass |
| **4** | **Frontend / Mobile App / BKO** | `ui/`, `app/` (PWA), `frontend/` (Site + `bko.*`) | `APP_ARCHITECTURE.md`, `BEST_PRACTICES.md`, `ui/` | Responsive `360px` check + `vite build` pass |
| **5** | **QA & Code Review** | Diff review, unit/E2E tests, a11y, security & bundle check | `CODE_REVIEW_AND_TESTS.md`, `git diff` | All tests green, zero secrets/RLS leaks |
| **6** | **DevOps & State Scribe** | `.github/workflows/`, Vercel deploys, `STATE.md`, `ROADMAP.md` | `DEPLOYMENT.md`, `STATE.md` | Deployed/verified + `STATE.md` updated + git commit |

## 3. Compact Subagent Prompts (Copy-Paste Ready)

### 1. Orchestrator / Triage Prompt
> Read `agents/STATE.md` and the `NEXT_TASK` block in `agents/ROADMAP.md`. Do not scan unrelated files. Output: (a) files to touch, (b) layer order (DB -> Backend -> UI/App/Frontend), (c) exact verification commands.

### 2. Database & Supabase Prompt
> Read `agents/BEST_PRACTICES.md` (Supabase section) and `supabase/migrations/`. Implement schema/RPC changes for `<T-XXX>` as a new timestamped migration. Enable RLS on every `public` table, wrap `auth.uid()` in `(select auth.uid())`, index all FKs, and verify with Supabase advisors (`get_issues`).

### 3. Backend NestJS Prompt
> Read `agents/APP_ARCHITECTURE.md` and `shared/src/types.ts`. Implement `<T-XXX>` in `backend/src/` following NestJS module boundaries, strict DTO validation, and model-agnostic `AiService` config from `ai_settings`. Run `npm.cmd run typecheck` and `npm.cmd test --workspace=backend`.

### 4. Mobile App & Web/BKO Prompt
> Read `agents/BEST_PRACTICES.md` (Mobile-First section) and `ui/src/`. Implement `<T-XXX>` prioritizing `360px–430px` viewports, `44px` touch targets, bottom-left `WhatsAppFloatingButton`, non-invasive `AdBannerSlot`, and lazy-loaded `bko.*` isolation. Run `npm.cmd run build`.

### 5. QA & Code Review Prompt
> Read `agents/CODE_REVIEW_AND_TESTS.md` and inspect `git diff`. Verify zero duplicated logic, strict types, RLS safety, mobile viewport layout, and passing `typecheck`, `test`, and `build` across affected workspaces.

### 6. DevOps & State Scribe Prompt
> Read `agents/DEPLOYMENT.md`. Verify CI/Vercel build status, tick `[x]` on `<T-XXX>` in `agents/ROADMAP.md`, overwrite `agents/STATE.md` (<= 120 lines) with the new `NEXT_TASK` and live URLs/commits, and create a conventional commit.
