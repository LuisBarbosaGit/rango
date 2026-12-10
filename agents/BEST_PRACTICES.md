# Rango — Engineering Best Practices

## 1. Mobile-First UX (Highest Priority)
- Design every screen for **`360px` to `430px` width first**, then scale up to tablet/desktop grids.
- **No horizontal page overflow** (`overflow-x: hidden` on root wrappers, scrollable carousels contained with `overflow-x: auto; scrollbar-width: none`).
- Minimum touch target: **`44x44px`** for buttons, nav tabs, category pills, map pins, and close icons.
- **Safe-area awareness**: Always offset bottom navigation and the **bottom-left `WhatsAppFloatingButton`** using `env(safe-area-inset-bottom)` so they never collide with iOS/Android gesture bars or each other (in `app/`, when bottom nav is visible, lift the floating WhatsApp button above the bottom nav bar).
- Keep images lazy-loaded (`loading="lazy"`) except the first visible hero banner (`fetchPriority="high"`).

## 2. TypeScript & Monorepo Hygiene
- Strict TypeScript (`"strict": true`) across all 5 workspaces.
- Single source of truth: put shared interfaces, constants, WhatsApp link builders, and Haversine/hours helpers in `@rango/shared` — never duplicate them in `backend`, `app`, or `frontend`.
- UI components shared between `app/` and `frontend/` live in `@rango/ui`.

## 3. NestJS Backend Standards (`backend/`)
- Keep controllers thin (validation & HTTP mapping only) and business logic in services.
- Validate all incoming payloads via DTO classes / explicit sanitization.
- Never hardcode AI provider keys or model IDs in controllers; always resolve through `ModelFactoryService` + `ai_settings`.
- Return consistent JSON envelopes and explicit HTTP status codes (`401`/`403` on unauthorized BKO calls).

## 4. Supabase & Postgres Security Rules
- Enable **RLS on every `public` table**.
- Always wrap `auth.uid()` in `(select auth.uid())` inside RLS policies to prevent per-row re-evaluation.
- Never authorize admins via `user_metadata` (user-editable). Verify `profiles.role = 'admin'` or `app_metadata`.
- Set `SET search_path = ''` on every Postgres function and `WITH (security_invoker = true)` on any view.
- Add indexes on every foreign key and RLS filter column.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` in `frontend/`, `app/`, or `VITE_*` variables.

## 5. Non-Invasive Monetization Ethics
- Never show modal ad popups, countdown locks, or ads covering the bottom-left WhatsApp CTA.
- Reserve explicit, bounded-height containers (`min-height` set to avoid CLS) labeled `"Publicidade"`.
