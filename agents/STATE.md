# Rango — Current State (Read This First, <= 120 Lines)

- **PROJECT**: Rango (Local Food & Drinks Hub -> Direct WhatsApp + Non-Invasive Ads)
- **CURRENT_PHASE**: Phase 0 Complete — Ready for Phase 1
- **NEXT_TASK**: T-009 (Google OAuth & Magic Link Auth polish in `app/` and `frontend/`)
- **GIT_BRANCH**: main
- **LAST_COMMIT**: pending_commit

## Completed Phase 0 (`T-001`..`T-008`)
- Multi-agent conveyor belt & token-saving harness protocols (`AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `agents/*`).
- Root monorepo (`shared/`, `ui/`, `backend/`, `app/`, `frontend/`) verified with `typecheck`, `test` (9/9), and `build`.
- Supabase `rango` provisioned in `sa-east-1` with 13 RLS-protected tables, `get_nearby_establishments` RPC, click log trigger, and seed data (`0` security warnings).
- GitHub Actions CI/CD pipeline written at `.github/workflows/ci-cd.yml`.
- 3 Vercel projects created & configured with monorepo build commands and Supabase env vars.

## Cloud Resources & Live IDs
- **Supabase Project**: `rango` (`id: asdtroxvtlxntiqfthbx`, `region: sa-east-1`)
- **Supabase URL**: `https://asdtroxvtlxntiqfthbx.supabase.co`
- **Supabase Publishable Key**: `sb_publishable_4INS92HDIRIYvA9VRTxiTg_2SKCM6BX`
- **Vercel Team**: `team_uBdTPizmvbYrK7lxt5ETEHc5`
- **Vercel `rango-api` (NestJS)**: `prj_6sWEONhS1LVb2fFX78zuAwI5bmGq` (root: `backend`)
- **Vercel `rango-web` (Site + `bko.*` / `/bko`)**: `prj_1RfjBZKxy42kdrb6wIiZLvvMlOE7` (root: `frontend`)
- **Vercel `rango-app` (Mobile PWA)**: `prj_5e6FmDk3h9d3Lhr3jyWZ97HdYAJ7` (root: `app`)
- **GitHub Remote**: `https://github.com/LuisBarbosaGit/rango.git` (Private)

## Pending Human Micro-Steps
1. Create empty **Private** repo `rango` at `https://github.com/new` and push: `git push -u origin main`.
2. Link `LuisBarbosaGit/rango` to `rango-api`, `rango-web`, and `rango-app` in Vercel (or ask the agent once pushed).
3. Add `GOOGLE_GENERATIVE_AI_API_KEY` on `rango-api` (optional; smart catalog fallback works without key).
4. Promote first BKO admin after signing up:
   `update public.profiles set role = 'admin' where id = '<auth_user_uuid>';`

## Quick Commands (Windows PowerShell: use `npm.cmd`)
- `npm.cmd run typecheck` | `npm.cmd test` | `npm.cmd run build`
- `npm.cmd run dev:backend` (`:3001`) | `npm.cmd run dev:app` (`:5174`) | `npm.cmd run dev:frontend` (`:5173`)
