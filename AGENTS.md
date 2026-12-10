# Rango — Harness Entrypoint (Token-Saving Protocol)

> Works with **Claude Code**, **Cursor**, **Antigravity**, **Windsurf**, **Codex**, or any agentic CLI.

## Mandatory Boot Sequence (DO NOT SKIP)
1. **Read `agents/STATE.md` FIRST** (~90 lines). Never scan the whole repo at startup.
2. **Read ONLY the next task block** (`NEXT_TASK`) inside `agents/ROADMAP.md` using search/line-range.
3. **Load ONLY 1 relevant spec** from `agents/` for the layer you are modifying:
   - `agents/APP_ARCHITECTURE.md` (monorepo map, subdomain BKO, AI adapter, WhatsApp & map flow)
   - `agents/BEST_PRACTICES.md` (mobile-first, TypeScript, NestJS, Supabase RLS, security)
   - `agents/CODE_REVIEW_AND_TESTS.md` (review checklist & verification commands)
   - `agents/DEPLOYMENT.md` (Supabase, GitHub Actions, Vercel deploys)
   - `agents/AGENT_ARCHITECTURE.md` (role prompts if running multi-agent pipeline)
4. **Execute & Verify**: run `npm.cmd run typecheck`, `npm.cmd test`, and `npm.cmd run build` (or scoped workspace tests).
5. **Update State**: tick `[x]` in `agents/ROADMAP.md` and overwrite `agents/STATE.md` in-place (keep `STATE.md` <= 120 lines).

## Monorepo Layout (NO `apps/` or `packages/` prefix)
- `shared/` — `@rango/shared` (types, DTOs, helpers, AI model catalog, fallback seed)
- `ui/` — `@rango/ui` (Orange `#FF5A1F` + Red `#E11D48` Design System & shared components)
- `backend/` — `@rango/backend` (NestJS API + Supabase + AI SDK model-agnostic adapter)
- `app/` — `@rango/app` (Mobile-first PWA Web App)
- `frontend/` — `@rango/frontend` (Public Responsive Site + Subdomain `bko.*` / `/bko` Backoffice)
- `supabase/` — SQL migrations & seed
- `agents/` — Multi-agent conveyor belt, state machine, roadmap, ADRs & guides
