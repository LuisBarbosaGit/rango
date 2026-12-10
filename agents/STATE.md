# Rango — Current State (Read This First, <= 120 Lines)

- **PROJECT**: Rango (Local Food & Drinks Hub -> Direct WhatsApp + Non-Invasive Ads)
- **CURRENT_PHASE**: Phase 1 Complete & Live on Vercel — Ready for Phase 2
- **NEXT_TASK**: T-014 (Supabase Storage buckets `establishments`, `banners`, `categories`, `ads`)
- **GIT_BRANCH**: main
- **LAST_COMMIT**: 94221e3 (updating STATE.md)

## Completed Phases (`T-001`..`T-013`)
- **Phase 0 (`T-001`..`T-008`)**: Multi-agent harness (`AGENTS.md`, `agents/*`), monorepo (`shared/`, `ui/`, `backend/`, `app/`, `frontend/`), Supabase schema/RLS/seed, CI/CD, Vercel production deploys live.
- **Phase 1 (`T-009`..`T-013`)**:
  - `T-009`: Google OAuth + Magic Link OTP + profile sync (`display_name`, `neighborhood`) in `app/` and `frontend/`.
  - `T-010`: Mobile `TasteOnboardingSheet` capturing neighborhood + taste tags for `Rango IA`.
  - `T-011`: `public.admin_audit_logs` table + NestJS `AuditLogInterceptor` + BKO Auditoria panel.
  - `T-012`: `@nestjs/throttler` global (60/min), AI recommend (12/min), WhatsApp click (25/min).
  - `T-013`: Admin user role management RLS (`profiles_update_admin`, prevents self-demotion) + BKO Usuários & Admins panel.

## Cloud Resources & Live URLs
- **Supabase Project**: `rango` (`id: asdtroxvtlxntiqfthbx`, `region: sa-east-1`, `https://asdtroxvtlxntiqfthbx.supabase.co`)
- **Owner Auto-Admin**: `luis.barbosa4256@gmail.com` auto-promoted to `admin` via `handle_new_user()` trigger
- **Vercel Team**: `team_uBdTPizmvbYrK7lxt5ETEHc5`
- **Live API (`rango-api`, `gru1`)**: `https://rango-api-one.vercel.app` (`prj_6sWEONhS1LVb2fFX78zuAwI5bmGq`)
- **Live Site + BKO (`rango-web`)**: `https://rango-web-eight.vercel.app` (`/bko` or `bko.*`) (`prj_1RfjBZKxy42kdrb6wIiZLvvMlOE7`)
- **Live Mobile PWA (`rango-app`)**: `https://rango-app-gilt.vercel.app` (`prj_5e6FmDk3h9d3Lhr3jyWZ97HdYAJ7`)
- **GitHub Repo**: `https://github.com/LuisBarbosaGit/rango.git` (Private)

## Quick Commands (Docker `make` or Windows PowerShell `npm.cmd`)
- **Docker**: `make up` (sobe `:3001`, `:5173`, `:5174`) | `make up-prod` | `make down` | `make logs`
- **Local**: `npm.cmd run typecheck` | `npm.cmd test` | `npm.cmd run build`
- `npm.cmd run dev:backend` (`:3001`) | `npm.cmd run dev:app` (`:5174`) | `npm.cmd run dev:frontend` (`:5173`)
