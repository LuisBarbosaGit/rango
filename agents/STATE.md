# Rango — Current State (Read This First, <= 120 Lines)

- **PROJECT**: Rango (Local Food & Drinks Hub -> Direct WhatsApp + Non-Invasive Ads)
- **CURRENT_PHASE**: Phase 5 Complete — Ready for Phase 6
- **NEXT_TASK**: T-035 (Events & "Agenda do Bairro" page with date filters and shareable event cards)
- **GIT_BRANCH**: main
- **LAST_COMMIT**: phase5-ai-streaming-tools-fallback

## Completed Phases (`T-001`..`T-034`, `T-046`, `T-047`)
- **Phase 0 (`T-001`..`T-008`)**: Multi-agent harness, monorepo, Supabase schema/RLS/seed, CI/CD, Docker + `Makefile`, Vercel apps.
- **Phase 1 (`T-009`..`T-013`)**: Google OAuth + Magic Link OTP, `TasteOnboardingSheet`, `admin_audit_logs`, `@nestjs/throttler`, BKO Users & Audit panels.
- **Phase 2 (`T-014`..`T-019` + UX/Perf)**: Storage buckets + WebP `MediaUploader`, `PhotoLightbox`, Google Maps/Waze links, per-item WhatsApp order buttons, 7-day `OpeningHoursEditor`, `pg_trgm` search, `RangoSkeleton`, Vite `manualChunks`.
- **Phase 3 (`T-020`..`T-024`, `T-046`)**: `InteractiveNearbyMap`, `rango_user_coords_v1` proximity ranking, `/?local=<slug>` + `ShareButton`.
- **Phase 4 (`T-025`..`T-029`, `T-047`)**: Optimistic favorites, verified reviews + admin replies, Realtime neighborhood chat + profanity filter + 15s cooldown, `establishment_reports` + `ReportIssueModal` + BKO moderation queues.
- **Phase 5 (`T-030`..`T-034`)**:
  - `T-030` & `T-031`: SSE streaming `POST /api/ai/recommend` (`streamText`) + 3 AI SDK tools (`searchNearbyEstablishments`, `findMenuItems`, `getTodayEvents`) + live-typing UI with clickable store/WhatsApp cards in `app/` and `frontend/`.
  - `T-032` & `T-034`: BKO AI Playground (`POST /api/bko/ai-playground`), token/BRL estimator (`estimatePromptTokens`, `estimateAiCostPer1kBRL`), daily per-user cap (`daily_user_limit`), `ai_usage_logs`, and configurable multi-provider fallback (`resolveModelChain`).
  - `T-033`: Daily highlights ranking (`selectDailyHighlights`) and AI highlight pills (`generateEstablishmentHighlightTags`) on `EstablishmentCard`.

## Cloud Resources & Live URLs
- **Supabase Project**: `rango` (`id: asdtroxvtlxntiqfthbx`, `region: sa-east-1`, `https://asdtroxvtlxntiqfthbx.supabase.co`)
- **Live API (`rango-api`, `gru1`)**: `https://rango-api-one.vercel.app` (`prj_6sWEONhS1LVb2fFX78zuAwI5bmGq`)
- **Live Site + BKO (`rango-web`)**: `https://rango-web-eight.vercel.app` (`prj_1RfjBZKxy42kdrb6wIiZLvvMlOE7`)
- **Live Mobile PWA (`rango-app`)**: `https://rango-app-gilt.vercel.app` (`prj_5e6FmDk3h9d3Lhr3jyWZ97HdYAJ7`)
- **GitHub Repo**: `https://github.com/LuisBarbosaGit/rango.git` (Private)

## Quick Commands (Docker `make` or Windows PowerShell `npm.cmd`)
- **Docker**: `make up` (`:3001`, `:5173`, `:5174`) | `make up-prod` | `make down` | `make logs`
- **Local**: `npm.cmd run typecheck` | `npm.cmd test` | `npm.cmd run build`
