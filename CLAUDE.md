# CLAUDE.md — Rango Project Instructions

Follow the token-efficient continuation protocol:
1. Read `agents/STATE.md` first (do NOT explore the whole repo before reading it).
2. Read only the `NEXT_TASK` section in `agents/ROADMAP.md`.
3. Read only the relevant guide (`agents/APP_ARCHITECTURE.md`, `agents/BEST_PRACTICES.md`, `agents/CODE_REVIEW_AND_TESTS.md`, or `agents/DEPLOYMENT.md`).
4. Respect strict directory separation (`backend/`, `frontend/`, `app/`, `shared/`, `ui/`, `supabase/`, `agents/`) — never introduce `apps/` or `packages/`.
5. On Windows PowerShell, invoke `npm.cmd` / `npx.cmd` instead of `npm` / `npx`.
6. After completing the task and passing tests/build, update `agents/ROADMAP.md` (`[x]`) and `agents/STATE.md` (keep <= 120 lines).
