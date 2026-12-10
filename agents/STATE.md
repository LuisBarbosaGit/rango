# Rango — Current State (Read This First, <= 120 Lines)

- **PROJECT**: Rango (Local Food & Drinks Hub -> Direct WhatsApp + Non-Invasive Ads)
- **CURRENT_PHASE**: Phase 2 Complete & Live on Vercel — Ready for Phase 3
- **NEXT_TASK**: T-020 (Map geolocation prompt, CEP/neighborhood fallback, and radius slider)
- **GIT_BRANCH**: main
- **LAST_COMMIT**: phase2-pending-push

## Completed Phases (`T-001`..`T-019`)
- **Phase 0 (`T-001`..`T-008`)**: Multi-agent harness, monorepo, Supabase schema/RLS/seed, CI/CD, Docker + `Makefile` (`make up`), Vercel apps.
- **Phase 1 (`T-009`..`T-013`)**: Google OAuth + Magic Link OTP, `TasteOnboardingSheet`, `admin_audit_logs` + `AuditLogInterceptor`, `@nestjs/throttler`, BKO Users & Audit panels.
- **Phase 2 (`T-014`..`T-019` + UX/Perf)**:
  - `T-014` & `T-015`: 4 Supabase Storage buckets (`establishments`, `banners`, `categories`, `ads`) + `MediaUploader` WebP compression in BKO.
  - `T-016`: `PhotoLightbox`, address copy button, Google Maps & Waze route buttons in `app/` and `frontend/`.
  - `T-017`: Per-item `Pedir no Whats` buttons with quantity formatting on `MenuItem` rows.
  - `T-018`: BKO 7-day `OpeningHoursEditor` + `America/Sao_Paulo` timezone evaluator (`Fecha em X min` badge).
  - `T-019`: `pg_trgm` indexes + `search_establishments(text)` RPC wired in NestJS, `app/`, and `frontend/`.
  - **Design/Perf**: `RangoSkeleton` shimmer loaders, keyboard focus rings, Vite `manualChunks` (`vendor-react`, `vendor-supabase`, `vendor-leaflet`).

## Cloud Resources & Live URLs
- **Supabase Project**: `rango` (`id: asdtroxvtlxntiqfthbx`, `region: sa-east-1`, `https://asdtroxvtlxntiqfthbx.supabase.co`)
- **Live API (`rango-api`, `gru1`)**: `https://rango-api-one.vercel.app` (`prj_6sWEONhS1LVb2fFX78zuAwI5bmGq`)
- **Live Site + BKO (`rango-web`)**: `https://rango-web-eight.vercel.app` (`prj_1RfjBZKxy42kdrb6wIiZLvvMlOE7`)
- **Live Mobile PWA (`rango-app`)**: `https://rango-app-gilt.vercel.app` (`prj_5e6FmDk3h9d3Lhr3jyWZ97HdYAJ7`)
- **GitHub Repo**: `https://github.com/LuisBarbosaGit/rango.git` (Private)

## Quick Commands (Docker `make` or Windows PowerShell `npm.cmd`)
- **Docker**: `make up` (`:3001`, `:5173`, `:5174`) | `make up-prod` | `make down` | `make logs`
- **Local**: `npm.cmd run typecheck` | `npm.cmd test` | `npm.cmd run build`
