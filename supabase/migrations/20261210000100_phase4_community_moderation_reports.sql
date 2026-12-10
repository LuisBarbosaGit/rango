-- Phase 4: Review admin replies, Realtime neighborhood chat, 15s chat cooldown, and establishment freshness reports

-- 1. Review replies & non-admin field protection
alter table public.reviews
  add column if not exists admin_reply text,
  add column if not exists admin_reply_author text,
  add column if not exists admin_replied_at timestamptz;

create or replace function public.protect_review_moderation_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_admin boolean;
begin
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  ) into v_is_admin;

  if not coalesce(v_is_admin, false) then
    new.is_approved := old.is_approved;
    new.admin_reply := old.admin_reply;
    new.admin_reply_author := old.admin_reply_author;
    new.admin_replied_at := old.admin_replied_at;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.protect_review_moderation_fields() from public, anon, authenticated;

drop trigger if exists reviews_protect_moderation on public.reviews;
create trigger reviews_protect_moderation
  before update on public.reviews
  for each row execute function public.protect_review_moderation_fields();

-- 2. Realtime on community_messages + 15s cooldown trigger + admin delete policy
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'community_messages'
  ) then
    alter publication supabase_realtime add table public.community_messages;
  end if;
end $$;

create index if not exists community_messages_user_created_idx
  on public.community_messages (user_id, created_at desc);

create or replace function public.enforce_community_chat_cooldown()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_admin boolean;
  v_last_created timestamptz;
begin
  if new.user_id is null then
    return new;
  end if;

  select exists (
    select 1 from public.profiles p
    where p.id = new.user_id and p.role = 'admin'
  ) into v_is_admin;

  if coalesce(v_is_admin, false) then
    return new;
  end if;

  select cm.created_at
  into v_last_created
  from public.community_messages cm
  where cm.user_id = new.user_id
  order by cm.created_at desc
  limit 1;

  if v_last_created is not null and v_last_created > now() - interval '15 seconds' then
    raise exception 'Aguarde 15 segundos antes de enviar outra mensagem.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke execute on function public.enforce_community_chat_cooldown() from public, anon, authenticated;

drop trigger if exists community_messages_cooldown on public.community_messages;
create trigger community_messages_cooldown
  before insert on public.community_messages
  for each row execute function public.enforce_community_chat_cooldown();

drop policy if exists "community_messages_admin_delete" on public.community_messages;
create policy "community_messages_admin_delete"
  on public.community_messages for delete
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

-- 3. Community Freshness Reports ("Reportar horário ou WhatsApp desatualizado")
create table if not exists public.establishment_reports (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.establishments(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  reporter_name text,
  report_type text not null check (report_type in ('wrong_hours', 'wrong_whatsapp', 'closed_permanently', 'wrong_address', 'other')),
  details text not null check (char_length(details) between 3 and 500),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  admin_note text,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists establishment_reports_status_idx
  on public.establishment_reports (status, created_at desc);

create index if not exists establishment_reports_est_idx
  on public.establishment_reports (establishment_id, created_at desc);

alter table public.establishment_reports enable row level security;

drop policy if exists "establishment_reports_insert_public" on public.establishment_reports;
create policy "establishment_reports_insert_public"
  on public.establishment_reports for insert
  to anon, authenticated
  with check (
    exists (
      select 1 from public.establishments e
      where e.id = establishment_id and e.is_active = true
    )
    and (user_id is null or user_id = (select auth.uid()))
  );

drop policy if exists "establishment_reports_admin_select" on public.establishment_reports;
create policy "establishment_reports_admin_select"
  on public.establishment_reports for select
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

drop policy if exists "establishment_reports_admin_update" on public.establishment_reports;
create policy "establishment_reports_admin_update"
  on public.establishment_reports for update
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));
