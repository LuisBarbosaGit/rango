# Rango — Current State (Read This First, <= 120 Lines)

- **PROJECT**: Rango (Local Food & Drinks Hub -> Direct WhatsApp + Non-Invasive Ads)
- **CURRENT_PHASE**: Phase 3 Complete — Ready for Phase 4
- **NEXT_TASK**: T-025 (Optimistic UI favorites sync with Supabase `public.favorites` in `app/` and `frontend/`)
- **GIT_BRANCH**: main
- **LAST_COMMIT**: phase3-geoloc-map-share

## Completed Phases (`T-001`..`T-024`, `T-046`)
- **Phase 0 (`T-001`..`T-008`)**: Multi-agent harness, monorepo, Supabase schema/RLS/seed, CI/CD, Docker + `Makefile` (`make up`), Vercel apps.
- **Phase 1 (`T-009`..`T-013`)**: Google OAuth + Magic Link OTP, `TasteOnboardingSheet`, `admin_audit_logs` + `AuditLogInterceptor`, `@nestjs/throttler`, BKO Users & Audit panels.
- **Phase 2 (`T-014`..`T-019` + UX/Perf)**: Storage buckets + WebP `MediaUploader`, `PhotoLightbox`, Google Maps/Waze links, per-item WhatsApp order buttons, 7-day `OpeningHoursEditor` (`America/Sao_Paulo`), `pg_trgm` `search_establishments`, `RangoSkeleton`, Vite `manualChunks`.
- **Phase 3 (`T-020`..`T-024`, `T-046`)**:
  - `T-020`..`T-023`: `@rango/ui` `InteractiveNearbyMap` with GPS Geolocation prompt, CEP/neighborhood manual search (`ViaCEP` + presets + Nominatim), `1km`–`25km` radius slider + circle, overlaid `"🟢 Aberto agora"` + category pills, zoom-based marker clustering (`clusterMapEstablishments`), custom orange/red SVG pins, and swipeable bottom-sheet shortcut with instant WhatsApp.
  - `T-024`: Persisted user coordinates/neighborhood (`rango_user_coords_v1`) ranking Home carousels & Site grid by proximity (`sortEstablishmentsByProximity`).
  - `T-046`: `/?local=<slug>` URL deep-linking + `ShareButton` (Web Share API + WhatsApp share + clipboard copy) on establishment detail views in `app/` and `frontend/`.

## Cloud Resources & Live URLs
- **Supabase Project**: `rango` (`id: asdtroxvtlxntiqfthbx`, `region: sa-east-1`, `https://asdtroxvtlxntiqfthbx.supabase.co`)
- **Live API (`rango-api`, `gru1`)**: `https://rango-api-one.vercel.app` (`prj_6sWEONhS1LVb2fFX78zuAwI5bmGq`)
- **Live Site + BKO (`rango-web`)**: `https://rango-web-eight.vercel.app` (`prj_1RfjBZKxy42kdrb6wIiZLvvMlOE7`)
- **Live Mobile PWA (`rango-app`)**: `https://rango-app-gilt.vercel.app` (`prj_5e6FmDk3h9d3Lhr3jyWZ97HdYAJ7`)
- **GitHub Repo**: `https://github.com/LuisBarbosaGit/rango.git` (Private)

## Quick Commands (Docker `make` or Windows PowerShell `npm.cmd`)
- **Docker**: `make up` (`:3001`, `:5173`, `:5174`) | `make up-prod` | `make down` | `make logs`
- **Local**: `npm.cmd run typecheck` | `npm.cmd test` | `npm.cmd run build`
