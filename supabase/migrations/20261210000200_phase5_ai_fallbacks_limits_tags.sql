-- Phase 5: AI fallback chain, daily user cap, usage logs, and establishment highlight tags

alter table public.ai_settings
  add column if not exists fallback_provider text default 'openai'
    check (fallback_provider is null or fallback_provider in ('google', 'openai', 'groq', 'openrouter')),
  add column if not exists fallback_model text default 'gpt-4o-mini',
  add column if not exists daily_user_limit integer not null default 20
    check (daily_user_limit between 1 and 500);

alter table public.establishments
  add column if not exists ai_tags text[] not null default '{}';

create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_key text not null check (char_length(user_key) between 1 and 128),
  provider text not null,
  model text not null,
  estimated_tokens integer not null default 0 check (estimated_tokens >= 0),
  mode text not null default 'ai',
  created_at timestamptz not null default now()
);

create index if not exists ai_usage_logs_user_created_idx
  on public.ai_usage_logs (user_key, created_at desc);

alter table public.ai_usage_logs enable row level security;

drop policy if exists "ai_usage_logs_select_admin" on public.ai_usage_logs;
create policy "ai_usage_logs_select_admin"
  on public.ai_usage_logs for select
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

drop policy if exists "ai_usage_logs_insert_public" on public.ai_usage_logs;
create policy "ai_usage_logs_insert_public"
  on public.ai_usage_logs for insert
  to anon, authenticated
  with check (char_length(user_key) between 1 and 128 and estimated_tokens between 0 and 10000);
