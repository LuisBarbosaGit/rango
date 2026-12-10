# Rango — Code Review & Testing Standards

## 1. Automated Verification Commands (Windows & CI)
> On Windows PowerShell, use `npm.cmd` (because `.ps1` script execution may be restricted).

```bash
npm.cmd run typecheck   # Type-checks shared, ui, backend, app, frontend
npm.cmd test            # Runs Vitest unit tests across workspaces
npm.cmd run build       # Builds shared -> ui -> backend -> app -> frontend
```

Scoped fast feedback during development:
```bash
npm.cmd test --workspace=shared
npm.cmd test --workspace=backend
npm.cmd run build --workspace=app
npm.cmd run build --workspace=frontend
```

## 2. Test Pyramid
- **Unit (`@rango/shared`, `@rango/backend`)**:
  - WhatsApp URL normalization & prefilled message encoding.
  - Haversine distance & opening-hours calculation across midnight.
  - `ModelFactoryService` provider/model switching & safe fallback when API key is missing.
- **Component (`@rango/ui`)**:
  - Bottom-left positioning & accessible labels on `WhatsAppFloatingButton`.
  - `AdBannerSlot` rendering both Google AdSense and partner banners cleanly.
- **Integration / E2E (Phase 7)**:
  - Mobile viewport (`360x800`) smoke test: Home -> Category filter -> Establishment detail -> WhatsApp link -> Map shortcut -> AI recommender -> BKO `/bko` login gate.

## 3. Mandatory Code Review Checklist (Before Every Commit)
- [ ] **No duplicated logic**: shared helpers live in `@rango/shared`, shared UI in `@rango/ui`.
- [ ] **Mobile-first**: tested mentally/visually at `360px` width; no clipped cards or overlapping fixed buttons.
- [ ] **WhatsApp FAB**: anchored **bottom-left**, never bottom-right, with WhatsApp icon & valid `wa.me` link.
- [ ] **Security**: zero secrets committed; `.env` gitignored; BKO routes require Supabase Auth + `admin` role.
- [ ] **Supabase**: new SQL migrations include RLS policies + FK indexes; `get_issues` returns zero critical/warning issues.
- [ ] **State sync**: `agents/ROADMAP.md` (`[x]`) and `agents/STATE.md` (`<= 120 lines`) updated accurately.
