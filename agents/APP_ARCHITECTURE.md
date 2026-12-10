# Rango — Application Architecture

## 1. Product Vision
**Rango** is a hyper-local discovery hub for establishments outside big delivery platforms (*botecos, bares, depósitos de bebidas, restaurantes caseiros, lanchonetes, espetinhos*). Users discover places via animated banners, visual categories, daily picks, interactive map, AI recommendations, and neighborhood chat, then connect **directly to the store's WhatsApp** via a persistent **bottom-left floating button**.

Monetization in MVP is **non-invasive advertising** (Google AdSense automatic slots + local partner banners in dedicated slots/tabs, never popups or interstitials).

## 2. Brand Identity & Design System (`ui/`)
- **Primary Orange**: `#FF5A1F` (hover `#EA460B`, soft `#FFF0E8`)
- **Primary Red**: `#E11D48` (crimson accent `#DC2626`, soft `#FFE4E8`)
- **Surfaces**: Warm Cream `#FFFBF7`, Pure Card `#FFFFFF`, Charcoal `#1C1917`, Muted Stone `#78716C`
- **WhatsApp CTA**: `#25D366` (dark `#128C7E`) — reserved exclusively for the bottom-left floating WhatsApp action.
- **Typography**: `Plus Jakarta Sans` (headings/UI) + `Inter` (body/dense info).

## 3. Monorepo Topology (Root-Level Workspaces)
- `shared/` (`@rango/shared`): Domain interfaces (`Establishment`, `Category`, `Banner`, `MenuItem`, `EventItem`, `Review`, `AdPlacement`, `AiSettings`), `AI_MODEL_CATALOG`, WhatsApp deep-link builder, Haversine distance calculator, opening-hours status evaluator, and demo fallback dataset.
- `ui/` (`@rango/ui`): Brand CSS theme + reusable React components (`RangoLogo`, `AnimatedBannerCarousel`, `CategoryCard`, `EstablishmentCard`, `ProductRecommendationCard`, `EventCard`, `AdBannerSlot`, `WhatsAppFloatingButton`, `RatingStars`).
- `backend/` (`@rango/backend`): NestJS REST API (`CatalogModule`, `AiModule`, `BkoModule`, `SupabaseModule`) compiled for both local Node server and Vercel Serverless (`api/index.ts`).
- `app/` (`@rango/app`): Dedicated **Mobile-First PWA Web App** (`manifest.webmanifest`) with bottom navigation (`Início`, `Mapa`, `Rango IA`, `Ofertas/Ads`, `Conta`) + Establishment Detail screen with interactive map and bottom-left floating WhatsApp button.
- `frontend/` (`@rango/frontend`):
  - **Public Responsive Site** (search, hero carousel, categories, daily picks, product picks, interactive map with shortcut card, events, non-invasive Google Ads slot, AI modal, local chat, footer, establishment detail).
  - **BKO Admin (`bko.*` / `/bko`)**: Lazy-loaded (`React.lazy`) admin surface activated automatically when `hostname.startsWith('bko.')` or pathname starts with `/bko`. Protected by Supabase Auth + `profiles.role === 'admin'`.

## 4. Key Architectural Flows
1. **Subdomain BKO Routing**:
   - Production DNS points `bko.<domain>` to the `rango-web` Vercel project.
   - `frontend/src/App.tsx` checks `window.location.hostname.startsWith('bko.') || window.location.pathname.startsWith('/bko')` and dynamically imports `BkoApp`. Public site users never download BKO JS chunks.
2. **Model-Agnostic AI Engine (`backend/src/ai/`)**:
   - `AiSettings` live in `public.ai_settings` (editable in BKO: `provider`, `model`, `temperature`, `max_tokens`, `system_prompt`, `is_enabled`).
   - `ModelFactoryService` uses Vercel AI SDK (`ai`) to instantiate `@ai-sdk/google` (default `gemini-2.5-flash-lite` for lowest cost & latency), `@ai-sdk/openai`, or OpenAI-compatible providers (`groq`, `openrouter`) dynamically without redeploying code.
   - If the configured provider API key is missing in env, `AiService` gracefully falls back to a deterministic local catalog matcher (`mode: 'smart-fallback'`) so UX never breaks.
3. **Geolocation & Interactive Map**:
   - `app/` and `frontend/` render Leaflet + OpenStreetMap tiles (zero API key required) with custom Rango pins.
   - `GET /api/establishments/nearby` calls Postgres RPC `public.get_nearby_establishments(p_lat, p_lng, p_radius_km, p_category_slug)`.
   - Clicking a map pin opens a compact shortcut card with photo, open/closed badge, distance, "Ver Local", and direct WhatsApp button.
4. **WhatsApp Direct Redirect**:
   - Every Establishment Detail view mounts `<WhatsAppFloatingButton />` anchored **bottom-left** (`left: 16px`), opening `https://wa.me/55...?text=...` and firing `POST /api/establishments/:id/whatsapp-click`.
