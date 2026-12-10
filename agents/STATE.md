# Rango — Current State (Read This First, <= 120 Lines)

- **PROJECT**: Rango (Local Food & Drinks Hub -> Direct WhatsApp + Non-Invasive Ads)
- **CURRENT_PHASE**: Phase 5 + UX Refinements (`T-035` Complete) — Next: `T-036`
- **NEXT_TASK**: T-036 (Banner scheduling `starts_at`/`ends_at` and animation presets in BKO)
- **GIT_BRANCH**: main
- **LAST_COMMIT**: ui-ux-events-map-carousel

## Completed Phases (`T-001`..`T-035`, `T-046`, `T-047`)
- **Phase 0 (`T-001`..`T-008`)**: Multi-agent harness, monorepo, Supabase schema/RLS/seed, CI/CD, Docker + `Makefile`, Vercel apps.
- **Phase 1 (`T-009`..`T-013`)**: Google OAuth + Magic Link OTP, `admin_audit_logs`, `@nestjs/throttler`, BKO Users & Audit panels.
- **Phase 2 (`T-014`..`T-019` + UX/Perf)**: Storage buckets + WebP `MediaUploader`, `PhotoLightbox`, Google Maps/Waze links, 7-day `OpeningHoursEditor`, `pg_trgm` search, `RangoSkeleton`, Vite `manualChunks`.
- **Phase 3 (`T-020`..`T-024`, `T-046`)**: `InteractiveNearbyMap` (GPS, CEP/bairro, `1-25km`, pills, clustering, SVG pins, horizontal draggable carousel), `rango_user_coords_v1` proximity ranking, `/?local=<slug>` + SVG `ShareButton`.
- **Phase 4 (`T-025`..`T-029`, `T-047`)**: Optimistic favorites, verified reviews + admin replies, Realtime neighborhood chat (Site), `establishment_reports` + `ReportIssueModal` + BKO moderation queues.
- **Phase 5 (`T-030`..`T-034`) + Gemini 3.5 + UX Refinements**:
  - Live `gemini-3.5-flash-lite` SSE streaming + grounded catalog/menu/events tools + multi-provider fallback on `rango-api`.
  - Bottom-right `AiFloatingButton` robot FAB with `"O que você quer pedir hoje?"` speech bubble, taller full-bleed `AnimatedBannerCarousel`, clean `CategoryCard` photos, dedicated `EventsPage` (`T-035`) replacing Parceiros tab in `app/` and linked in `SiteApp` navbar, and removed Gostinhos & Chat Local from App's `IA` tab.

## Cloud Resources & Live URLs
- **Supabase Project**: `rango` (`id: asdtroxvtlxntiqfthbx`, `region: sa-east-1`, `https://asdtroxvtlxntiqfthbx.supabase.co`)
- **Live API (`rango-api`, `gru1`)**: `https://rango-api-one.vercel.app` (`prj_6sWEONhS1LVb2fFX78zuAwI5bmGq`)
- **Live Site + BKO (`rango-web`)**: `https://rango-web-eight.vercel.app` (`prj_1RfjBZKxy42kdrb6wIiZLvvMlOE7`)
- **Live Mobile PWA (`rango-app`)**: `https://rango-app-gilt.vercel.app` (`prj_5e6FmDk3h9d3Lhr3jyWZ97HdYAJ7`)
- **GitHub Repo**: `https://github.com/LuisBarbosaGit/rango.git` (Private)

## Quick Commands (Docker `make` or Windows PowerShell `npm.cmd`)
- **Docker**: `make up` (`:3001`, `:5173`, `:5174`) | `make up-prod` | `make down` | `make logs`
- **Local**: `npm.cmd run typecheck` | `npm.cmd test` | `npm.cmd run build`
