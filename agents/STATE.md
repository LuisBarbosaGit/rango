# Rango — Current State (Read This First, <= 120 Lines)

- **PROJECT**: Rango (Local Food & Drinks Hub -> Direct WhatsApp + Non-Invasive Ads)
- **CURRENT_PHASE**: Phase 4 Complete — Ready for Phase 5
- **NEXT_TASK**: T-030 (Streaming SSE AI recommender `POST /api/ai/recommend` with live typing UI)
- **GIT_BRANCH**: main
- **LAST_COMMIT**: phase4-community-favorites-realtime-reports

## Completed Phases (`T-001`..`T-029`, `T-046`, `T-047`)
- **Phase 0 (`T-001`..`T-008`)**: Multi-agent harness, monorepo, Supabase schema/RLS/seed, CI/CD, Docker + `Makefile`, Vercel apps.
- **Phase 1 (`T-009`..`T-013`)**: Google OAuth + Magic Link OTP, `TasteOnboardingSheet`, `admin_audit_logs`, `@nestjs/throttler`, BKO Users & Audit panels.
- **Phase 2 (`T-014`..`T-019` + UX/Perf)**: Storage buckets + WebP `MediaUploader`, `PhotoLightbox`, Google Maps/Waze links, per-item WhatsApp order buttons, 7-day `OpeningHoursEditor`, `pg_trgm` search, `RangoSkeleton`, Vite `manualChunks`.
- **Phase 3 (`T-020`..`T-024`, `T-046`)**: `InteractiveNearbyMap` (GPS, CEP/bairro, `1-25km`, pills, clustering, SVG pins, swipeable shortcut), `rango_user_coords_v1` proximity sorting, `/?local=<slug>` + `ShareButton`.
- **Phase 4 (`T-025`..`T-029`, `T-047`)**:
  - `T-025` & `T-026`: Optimistic favorites sync with rollback & toast + verified review submission (`onConflict`) + live `avg_rating`/`review_count` refresh via `reviews_rating_sync`.
  - `T-027`: `reviews.admin_reply` + field protection trigger + BKO review moderation filters & reply editor (`PATCH /api/bko/reviews/:id`).
  - `T-028` & `T-029`: Supabase Realtime `community_messages` publication + live subscriptions grouped by neighborhood + PT-BR profanity filter (`sanitizeCommunityMessage`) + 15s cooldown (client + Postgres trigger) + BKO chat moderation (`GET/PATCH/DELETE /api/bko/chat`).
  - `T-047`: `public.establishment_reports` + `ReportIssueModal` + BKO freshness queue (`GET/PATCH /api/bko/reports`).

## Cloud Resources & Live URLs
- **Supabase Project**: `rango` (`id: asdtroxvtlxntiqfthbx`, `region: sa-east-1`, `https://asdtroxvtlxntiqfthbx.supabase.co`)
- **Live API (`rango-api`, `gru1`)**: `https://rango-api-one.vercel.app` (`prj_6sWEONhS1LVb2fFX78zuAwI5bmGq`)
- **Live Site + BKO (`rango-web`)**: `https://rango-web-eight.vercel.app` (`prj_1RfjBZKxy42kdrb6wIiZLvvMlOE7`)
- **Live Mobile PWA (`rango-app`)**: `https://rango-app-gilt.vercel.app` (`prj_5e6FmDk3h9d3Lhr3jyWZ97HdYAJ7`)
- **GitHub Repo**: `https://github.com/LuisBarbosaGit/rango.git` (Private)

## Quick Commands (Docker `make` or Windows PowerShell `npm.cmd`)
- **Docker**: `make up` (`:3001`, `:5173`, `:5174`) | `make up-prod` | `make down` | `make logs`
- **Local**: `npm.cmd run typecheck` | `npm.cmd test` | `npm.cmd run build`
