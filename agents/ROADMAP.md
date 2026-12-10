# Rango — Development Roadmap (`T-001` to `T-045`)

> **Harness Rule**: Search for your `NEXT_TASK` ID (e.g. `T-009`), read ONLY that section, implement, verify, mark `[x]`, and update `agents/STATE.md`.

---

## Phase 0 — Foundation, Multi-Agent System & Cloud MVP
- [x] **T-001**: Multi-agent architecture, token-efficient state machine (`STATE.md`), guides & root harness pointers (`AGENTS.md`, `CLAUDE.md`, `.cursorrules`).
- [x] **T-002**: Root monorepo (`shared/`, `ui/`, `backend/`, `frontend/`, `app/`) & Rango Brand Design System (Orange `#FF5A1F`, Red `#E11D48`, WhatsApp `#25D366` bottom-left FAB).
- [x] **T-003**: Supabase project provisioning (`sa-east-1`), complete Postgres schema (12+ tables), RLS policies, indexes, RPCs (`get_nearby_establishments`), click log trigger, and initial seed data.
- [x] **T-004**: NestJS Backend MVP (`Catalog`, `Nearby`, `AI Recommender` with `gemini-2.5-flash-lite` default + hot-swappable `ai_settings`, `BKO Admin` endpoints) + Vercel serverless entrypoint.
- [x] **T-005**: Mobile-First PWA Web App (`app/`) MVP: animated banners, decorative categories, daily & product recommendations, events, Leaflet nearby map with shortcut card, Rango IA + local neighborhood chat, discreet Ads tab, simple login + favorites/reviews, Establishment detail with **bottom-left floating WhatsApp button** & bottom nav bar.
- [x] **T-006**: Responsive Public Site & Lazy Subdomain BKO (`frontend/`) MVP: public mobile/desktop hub + `bko.*` / `/bko` protected Admin with CRUD/config for establishments, categories, animated banners, product picks, reviews, Google Ads/partner slots, and AI model settings.
- [x] **T-007**: Git repository initialization (private repo config) & GitHub Actions CI/CD workflow (`.github/workflows/ci-cd.yml`).
- [x] **T-008**: Vercel cloud project provisioning (`rango-api`, `rango-web`, `rango-app`) with monorepo build settings & Supabase envs (ready for GitHub push & auto-deploy).

---

## Phase 1 — Auth, User Profiles & BKO Security Hardening
- [x] **T-009**: Add Google OAuth & Magic Link auth flows alongside email/password in `app/` and `frontend/`, syncing `display_name` and `neighborhood` into `public.profiles`.
- [x] **T-010**: Build mobile onboarding sheet in `app/` to capture user taste tags (`boteco`, `comida-caseira`, `deposito`, `lanches`, `churrasco`, `economico`) for personalized AI picks.
- [x] **T-011**: Add BKO audit log table (`public.admin_audit_logs`) + NestJS interceptor recording every admin create/update/delete action.
- [x] **T-012**: Implement NestJS request throttling (`@nestjs/throttler`) on AI chat, WhatsApp click tracking, and community chat endpoints.
- [x] **T-013**: Add BKO admin user management panel (promote/revoke admin role via secure RLS & endpoint).

## Phase 2 — Rich Catalog, Media Storage & Establishment Detail
- [x] **T-014**: Provision Supabase Storage buckets (`establishments`, `banners`, `categories`, `ads`) with public read and admin-only upload RLS policies.
- [x] **T-015**: Add drag-and-drop image upload with client-side WebP compression in BKO (`frontend/src/bko/`) for logos, covers, galleries, banners, and menu items.
- [x] **T-016**: Upgrade Establishment Detail page (`app/` & `frontend/`) with full-screen photo lightbox, copyable address, and direct "Como chegar (Google Maps / Waze)" buttons.
- [x] **T-017**: Add per-item WhatsApp ordering shortcut on `MenuItem` cards (e.g., `"Olá! Vi no Rango e quero pedir: 1x Porção de Torresmo"`).
- [x] **T-018**: Add structured Opening Hours editor in BKO + timezone-aware (`America/Sao_Paulo`) real-time "Aberto agora / Fecha em X min" badge.
- [x] **T-019**: Add full-text & trigram search index (`pg_trgm`) on establishments & menu items so queries match dishes as well as store names.

## Phase 3 — Geolocation & Interactive Nearby Map
- [x] **T-020**: Upgrade Map screen with browser Geolocation permission prompt, CEP/neighborhood manual search fallback, and radius slider (`1km`–`25km`).
- [x] **T-021**: Add category & "Aberto agora" quick filter pills overlaid smoothly at the top of the Leaflet map.
- [x] **T-022**: Add marker clustering & custom SVG orange/red category pins on the map.
- [x] **T-023**: Enhance map pin click bottom-sheet shortcut with quick swipe between nearby establishments and instant WhatsApp action.
- [x] **T-024**: Persist last known user coordinates/neighborhood locally to rank Home carousels by proximity automatically.
- [x] **T-046**: Add URL deep-linking (`/?local=<slug>`) + Web Share API (`"Compartilhar no WhatsApp"`) on establishment detail pages in `app/` and `frontend/`.

## Phase 4 — Favorites, Verified Reviews & Local Community Chat
- [x] **T-025**: Implement optimistic UI sync with Supabase `public.favorites` in `app/` and `frontend/`.
- [x] **T-026**: Enable authenticated rating & review submission (`1-5` stars + comment) with automatic `avg_rating` / `review_count` Postgres trigger verification.
- [x] **T-027**: Add BKO review moderation queue (approve, hide, reply as establishment/Rango).
- [x] **T-028**: Connect Local Neighborhood Chat in `app/` and `frontend/` to Supabase Realtime (`postgres_changes` on `public.community_messages`) grouped by neighborhood.
- [x] **T-029**: Add profanity filter, 15s message cooldown, and BKO moderation controls for `community_messages`.
- [x] **T-047**: Add community "Reportar horário ou WhatsApp desatualizado" action feeding a BKO data-freshness review queue.

## Phase 5 — AI Recommender & Cost-Controlled Personalization
- [x] **T-030**: Upgrade `POST /api/ai/recommend` to streaming SSE responses (`streamText` from Vercel AI SDK) with live typing UI in `app/` and `frontend/`.
- [x] **T-031**: Add AI tool-calling (`searchNearbyEstablishments`, `findMenuItems`, `getTodayEvents`) so the LLM recommends real open places with live clickable cards.
- [x] **T-032**: Expand BKO AI Config panel with a live "Testar Prompt" playground, token usage estimator, and daily AI request cap per user.
- [x] **T-033**: Add automatic daily recommendation highlights & AI-generated short tags (`"Ideal pra happy hour"`, `"Entrega rápida no Whats"`).
- [x] **T-034**: Add multi-provider fallback chain (e.g. `google/gemini-2.5-flash-lite` -> `openai/gpt-4o-mini`) configurable in BKO.

## Phase 6 — Events, Animated Banners & Non-Invasive Monetization
- [ ] **T-035**: Add full Events & "Agenda do Bairro" page with date filters (*Hoje, Fim de Semana, Gratuito*) and shareable event cards.
- [ ] **T-036**: Add banner scheduling (`starts_at`, `ends_at`) and animation presets in BKO (`pulse-glow`, `gradient-shift`, `slide-shine`).
- [ ] **T-037**: Integrate Google AdSense script loader (`VITE_ADSENSE_CLIENT`) cleanly inside `AdBannerSlot` with zero layout shift (CLS = 0).
- [ ] **T-038**: Add partner ad impression & click analytics table + BKO monetization dashboard (WhatsApp clicks, top establishments, ad CTR).
- [ ] **T-039**: Add "Quero divulgar meu comércio no Rango" self-service lead form redirecting to Rango's commercial WhatsApp.
- [ ] **T-048**: Add BKO-managed "Verificado no Bairro / Sem Taxa de App" trust badge on establishment cards & detail pages.

## Phase 7 — PWA Polish, SEO, Performance & Production Launch
- [ ] **T-040**: Add Vite PWA Service Worker (`vite-plugin-pwa`) for offline shell caching, custom install banner ("Instalar App Rango"), and crisp app icons.
- [ ] **T-041**: Add dynamic SEO metadata, OpenGraph cards, `sitemap.xml`, and Schema.org `LocalBusiness` JSON-LD on `frontend/` establishment pages.
- [ ] **T-042**: Run Chrome/Lighthouse Core Web Vitals audit (LCP < 2.0s on mobile 4G, Accessibility >= 95).
- [ ] **T-043**: Add Playwright E2E suite running against mobile `360x800` & desktop `1280x800` viewports in GitHub Actions.
- [ ] **T-044**: Configure custom production domains (`rango...`, `app.rango...`, `bko.rango...`, `api.rango...`) & SSL in Vercel.
- [ ] **T-045**: Final production security audit (`supabase get_issues`, Vercel logs check) & v1.0 release tag.
- [ ] **T-049**: Add global React Error Boundary + client error reporting hook across `app/` and `frontend/` so runtime crashes degrade gracefully.
