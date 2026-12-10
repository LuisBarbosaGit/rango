# ADR 0001 — Foundation Stack, Monorepo Layout & Cost-Effective AI

- **Date**: 2026-12-09
- **Status**: Accepted

## Context
Rango needs a mobile-first discovery PWA (`app/`), a responsive public website + subdomain Backoffice (`frontend/` with `bko.*`), a NestJS backend (`backend/`), shared domain & UI packages (`shared/`, `ui/`), Supabase Postgres/Auth, Vercel MVP hosting, and a token-efficient multi-agent development conveyor belt (`agents/`).

## Decisions
1. **Root-Level Workspaces (`shared/`, `ui/`, `backend/`, `frontend/`, `app/`)**: Avoids nested `apps/` and `packages/` directories while maintaining strict separation via npm workspaces (`@rango/*`).
2. **NestJS on Vercel Functions (Node.js 26 Fluid Compute)**: Exposes `backend/api/index.ts` as a serverless NestJS adapter while preserving standard `src/main.ts` for local dev and future container/VPS scaling.
3. **Subdomain BKO inside `frontend/` via Lazy Code-Splitting**: `frontend/` detects `hostname.startsWith('bko.')` or `/bko` and dynamically loads `BkoApp`. This keeps MVP deployment simple on Vercel Hobby while preventing admin bundle leakage to public visitors and remaining trivial to split later.
4. **Model-Agnostic AI Adapter (`ModelFactoryService`)**: Uses Vercel AI SDK (`ai` + `@ai-sdk/google` / `@ai-sdk/openai`) reading `provider`, `model`, `temperature`, `max_tokens`, and `system_prompt` from `public.ai_settings`. Defaults to `google / gemini-2.5-flash-lite` for minimal cost and latency, with deterministic local catalog fallback if an API key is absent.
5. **Zero-Key Map Engine (Leaflet + OpenStreetMap)**: Delivers fast, interactive mobile maps and pin shortcut cards without Google Maps billing lock-in.
6. **Non-Invasive Monetization**: Google AdSense & partner slots are confined to bounded `AdBannerSlot` containers and a dedicated tab — never obstructing content or the bottom-left WhatsApp CTA.
