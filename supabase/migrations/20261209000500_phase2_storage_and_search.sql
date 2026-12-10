-- Phase 2: Storage buckets (T-014) + trigram dish/store search (T-019)

-- ---------------------------------------------------------------------------
-- T-014: Public media buckets with admin-only writes
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('establishments', 'establishments', true, 5242880, array['image/webp', 'image/jpeg', 'image/png']),
  ('banners', 'banners', true, 5242880, array['image/webp', 'image/jpeg', 'image/png']),
  ('categories', 'categories', true, 5242880, array['image/webp', 'image/jpeg', 'image/png']),
  ('ads', 'ads', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "rango_media_admin_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id in ('establishments', 'banners', 'categories', 'ads')
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
  );

create policy "rango_media_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('establishments', 'banners', 'categories', 'ads')
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
  );

create policy "rango_media_admin_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('establishments', 'banners', 'categories', 'ads')
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
  )
  with check (
    bucket_id in ('establishments', 'banners', 'categories', 'ads')
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
  );

create policy "rango_media_admin_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('establishments', 'banners', 'categories', 'ads')
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
  );

-- ---------------------------------------------------------------------------
-- T-019: Trigram search across stores and dishes
-- ---------------------------------------------------------------------------
create extension if not exists pg_trgm with schema extensions;

create index if not exists establishments_name_trgm_idx
  on public.establishments using gin (name extensions.gin_trgm_ops);
create index if not exists establishments_short_desc_trgm_idx
  on public.establishments using gin (short_description extensions.gin_trgm_ops);
create index if not exists menu_items_name_trgm_idx
  on public.menu_items using gin (name extensions.gin_trgm_ops);

create or replace function public.search_establishments(p_query text)
returns setof public.establishments
language sql
stable
security invoker
set search_path = ''
as $$
  with q as (select '%' || trim(coalesce(p_query, '')) || '%' as pattern, trim(coalesce(p_query, '')) as raw)
  select e.*
  from public.establishments e, q
  where e.is_active = true
    and length(q.raw) >= 2
    and (
      e.name ilike q.pattern
      or e.short_description ilike q.pattern
      or e.neighborhood ilike q.pattern
      or exists (
        select 1 from public.menu_items m
        where m.establishment_id = e.id
          and m.is_available = true
          and (m.name ilike q.pattern or coalesce(m.description, '') ilike q.pattern)
      )
    )
  order by extensions.similarity(e.name, q.raw) desc, e.avg_rating desc
  limit 30;
$$;

grant execute on function public.search_establishments(text) to anon, authenticated;
