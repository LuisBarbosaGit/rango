-- Phase 1: Admin Audit Logs (T-011) & Admin User Role Management RLS (T-013)

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references auth.users(id) on delete set null,
  admin_email text,
  action text not null,
  entity_type text not null,
  entity_id text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_logs_created_idx on public.admin_audit_logs (created_at desc);
create index if not exists admin_audit_logs_admin_idx on public.admin_audit_logs (admin_user_id);

alter table public.admin_audit_logs enable row level security;

create policy "admin_audit_logs_select_admin"
  on public.admin_audit_logs for select
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

create policy "admin_audit_logs_insert_admin"
  on public.admin_audit_logs for insert
  to authenticated
  with check (
    (select auth.uid()) = admin_user_id
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
  );

create policy "profiles_update_admin"
  on public.profiles for update
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
  with check (
    exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
    and role in ('user', 'admin')
    and (id <> (select auth.uid()) or role = 'admin')
  );
