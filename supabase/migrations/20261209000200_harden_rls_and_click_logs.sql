-- Replace public SECURITY DEFINER RPC execution with insert-only click log table + trigger

revoke execute on function public.increment_whatsapp_click(uuid) from public, anon, authenticated;

create table if not exists public.whatsapp_click_logs (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.establishments(id) on delete cascade,
  source_surface text not null default 'app',
  created_at timestamptz not null default now()
);

create index if not exists whatsapp_click_logs_est_idx on public.whatsapp_click_logs (establishment_id, created_at desc);

alter table public.whatsapp_click_logs enable row level security;

create policy "whatsapp_click_logs_insert_public"
  on public.whatsapp_click_logs for insert
  to anon, authenticated
  with check (exists (select 1 from public.establishments e where e.id = establishment_id and e.is_active = true));

create policy "whatsapp_click_logs_select_admin"
  on public.whatsapp_click_logs for select
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

create or replace function public.on_whatsapp_click_logged()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.establishments
  set whatsapp_clicks = whatsapp_clicks + 1
  where id = new.establishment_id and is_active = true;
  return null;
end;
$$;

revoke execute on function public.on_whatsapp_click_logged() from public, anon, authenticated;

create or replace trigger whatsapp_click_counter_sync
  after insert on public.whatsapp_click_logs
  for each row execute function public.on_whatsapp_click_logged();

create policy "ai_settings_public_select"
  on public.ai_settings for select
  to anon, authenticated
  using (true);
