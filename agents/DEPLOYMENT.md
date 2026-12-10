# Rango — Deployment & CI/CD Runbook

## 1. Architecture on Cloud
| Component | Platform | Workspace | Live Routing |
|---|---|---|---|
| Database & Auth | Supabase (`sa-east-1`) | `supabase/` | Postgres + Auth + RPC |
| Backend API | Vercel Functions (Node.js 26) | `backend/` (`rango-api`) | `/api/*` |
| Public Site + BKO | Vercel Static SPA | `frontend/` (`rango-web`) | `rango.*` & `bko.*` (or `/bko`) |
| Mobile PWA App | Vercel Static SPA | `app/` (`rango-app`) | `app.rango.*` |

## 2. Environment Variables
### `backend` (`rango-api`)
- `SUPABASE_URL` — Supabase project URL
- `SUPABASE_PUBLISHABLE_KEY` — Supabase publishable/anon key
- `SUPABASE_SERVICE_ROLE_KEY` — (optional, server-only for privileged BKO admin tasks)
- `GOOGLE_GENERATIVE_AI_API_KEY` — Gemini API key (default cheapest model: `gemini-2.5-flash-lite`)
- `OPENAI_API_KEY` / `GROQ_API_KEY` — optional if switching AI provider in BKO
- `CORS_ORIGINS` — comma-separated frontend/app origins

### `frontend` (`rango-web`) & `app` (`rango-app`)
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_API_URL` — `https://<rango-api-url>`
- `VITE_ADSENSE_CLIENT` — optional Google AdSense publisher ID (`ca-pub-...`)

## 3. Automated Pipeline (`.github/workflows/ci-cd.yml`)
1. Every PR & push to `main` runs `npm ci`, `npm run typecheck`, `npm test`, and `npm run build`.
2. On push to `main`, if `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID_*` secrets are configured in GitHub (or via Vercel Git integration), each workspace builds and deploys automatically.

## 4. Subdomain Configuration (`bko.*`)
1. In Vercel -> Project `rango-web` -> **Settings -> Domains**, add:
   - `seudominio.com.br` (Public Site)
   - `bko.seudominio.com.br` (automatically renders BKO Admin via hostname detection)
2. In Project `rango-app` -> **Settings -> Domains**, add `app.seudominio.com.br`.
3. In Project `rango-api` -> **Settings -> Domains**, add `api.seudominio.com.br` and update `VITE_API_URL`.

## 5. Rollback Procedure
- **Vercel**: `vercel rollback <deployment-url>` or promote the previous `READY` deployment in Vercel Dashboard.
- **Database**: Never edit applied migrations retroactively; create a new compensating migration in `supabase/migrations/`.

## 6. Local Docker + Makefile (`make up`)
- `make up` — builds and starts `backend` (`:3001`), `frontend` (`:5173` Site + `/bko`), and `app` (`:5174` PWA) in dev mode with hot reload.
- `make up-prod` — builds and serves compiled NestJS + Nginx SPA containers locally.
- `make down` / `make restart` / `make logs` / `make ps` / `make test` / `make clean`
- Files: `Makefile`, `docker-compose.yml`, `docker-compose.prod.yml`, `docker/Dockerfile.backend`, `docker/Dockerfile.web`, `docker/nginx.spa.conf`, `.dockerignore`.
