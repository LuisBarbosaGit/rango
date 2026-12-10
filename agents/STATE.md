# Rango — Current State (Read This First, <= 120 Lines)

- **PROJECT**: Rango (Local Food & Drinks Hub -> Direct WhatsApp + Non-Invasive Ads)
- **CURRENT_PHASE**: Phase 1 Complete — Ready for Phase 2
- **NEXT_TASK**: T-014 (Supabase Storage buckets `establishments`, `banners`, `categories`, `ads`)
- **GIT_BRANCH**: main
- **LAST_COMMIT**: phase1-pending-push

## Completed Phases (`T-001`..`T-013`)
- **Phase 0 (`T-001`..`T-008`)**: Multi-agent harness (`AGENTS.md`, `agents/*`), monorepo (`shared/`, `ui/`, `backend/`, `app/`, `frontend/`), Supabase schema/RLS/seed, CI/CD, Vercel projects provisioned.
- **Phase 1 (`T-009`..`T-013`)**:
  - `T-009`: Google OAuth + Magic Link OTP + profile sync (`display_name`, `neighborhood`) in `app/` and `frontend/`.
  - `T-010`: Mobile `TasteOnboardingSheet` capturing neighborhood + taste tags for `Rango IA`.
  - `T-011`: `public.admin_audit_logs` table + NestJS `AuditLogInterceptor` + BKO Auditoria panel.
  - `T-012`: `@nestjs/throttler` global (60/min), AI recommend (12/min), WhatsApp click (25/min).
  - `T-013`: Admin user role management RLS (`profiles_update_admin`, prevents self-demotion) + BKO Usuários & Admins panel.

## Cloud Resources & Live IDs
- **Supabase Project**: `rango` (`id: asdtroxvtlxntiqfthbx`, `region: sa-east-1`)
- **Supabase URL**: `https://asdtroxvtlxntiqfthbx.supabase.co`
- **Supabase Publishable Key**: `sb_publishable_4INS92HDIRIYvA9VRTxiTg_2SKCM6BX`
- **Owner Auto-Admin**: `luis.barbosa4256@gmail.com` auto-promoted to `admin` via `handle_new_user()` trigger
- **Vercel Team**: `team_uBdTPizmvbYrK7lxt5ETEHc5`
- **Vercel `rango-api` (NestJS)**: `prj_6sWEONhS1LVb2fFX78zuAwI5bmGq` (root: `backend`)
- **Vercel `rango-web` (Site + `bko.*` / `/bko`)**: `prj_1RfjBZKxy42kdrb6wIiZLvvMlOE7` (root: `frontend`)
- **Vercel `rango-app` (Mobile PWA)**: `prj_5e6FmDk3h9d3Lhr3jyWZ97HdYAJ7` (root: `app`)
- **GitHub Remote**: `https://github.com/LuisBarbosaGit/rango.git` (Private)

## Quick Commands (Windows PowerShell: use `npm.cmd`)
- `npm.cmd run typecheck` | `npm.cmd test` | `npm.cmd run build`
- `npm.cmd run dev:backend` (`:3001`) | `npm.cmd run dev:app` (`:5174`) | `npm.cmd run dev:frontend` (`:5173`)
