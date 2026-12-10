-- Rango Initial Schema, RLS Policies, Indexes, Triggers & RPCs
-- Target: Supabase Postgres 17 (sa-east-1)

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Profiles & Role Helper
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  neighborhood text default 'Centro',
  taste_tags text[] not null default '{}',
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);

alter table public.profiles enable row level security;

create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using (
    (select auth.uid()) = id
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

create policy "profiles_insert_self_user"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id and role = 'user');

create policy "profiles_update_self_user"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
  );

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 2. Categories
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  icon text not null default 'utensils',
  image_url text,
  accent_color text not null default '#FF5A1F',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists categories_active_sort_idx on public.categories (is_active, sort_order);

alter table public.categories enable row level security;

create policy "categories_public_select"
  on public.categories for select
  to anon, authenticated
  using (
    is_active = true
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

create policy "categories_admin_all"
  on public.categories for all
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

-- ---------------------------------------------------------------------------
-- 3. Establishments
-- ---------------------------------------------------------------------------
create table if not exists public.establishments (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  establishment_type text not null default 'restaurante',
  short_description text not null,
  description text not null,
  whatsapp_number text not null,
  whatsapp_message text default 'Olá! Vi seu estabelecimento no Rango e gostaria de fazer um pedido/tirar uma dúvida.',
  phone text,
  website_url text,
  instagram_url text,
  address_line text not null,
  neighborhood text not null,
  city text not null default 'São Paulo',
  state text not null default 'SP',
  latitude double precision not null,
  longitude double precision not null,
  opening_hours jsonb not null default '{}'::jsonb,
  cover_image_url text not null,
  logo_url text,
  price_tier smallint not null default 2 check (price_tier between 1 and 4),
  avg_rating numeric(3,2) not null default 4.80,
  review_count integer not null default 0,
  is_featured boolean not null default false,
  is_daily_pick boolean not null default false,
  daily_pick_note text,
  whatsapp_clicks bigint not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists establishments_category_id_idx on public.establishments (category_id);
create index if not exists establishments_active_featured_idx on public.establishments (is_active, is_featured, is_daily_pick);
create index if not exists establishments_coords_idx on public.establishments (latitude, longitude);
create index if not exists establishments_neighborhood_idx on public.establishments (neighborhood);

alter table public.establishments enable row level security;

create policy "establishments_public_select"
  on public.establishments for select
  to anon, authenticated
  using (
    is_active = true
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

create policy "establishments_admin_all"
  on public.establishments for all
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

-- ---------------------------------------------------------------------------
-- 4. Establishment Photos
-- ---------------------------------------------------------------------------
create table if not exists public.establishment_photos (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.establishments(id) on delete cascade,
  image_url text not null,
  caption text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists establishment_photos_est_id_idx on public.establishment_photos (establishment_id, sort_order);

alter table public.establishment_photos enable row level security;

create policy "establishment_photos_public_select"
  on public.establishment_photos for select
  to anon, authenticated
  using (true);

create policy "establishment_photos_admin_all"
  on public.establishment_photos for all
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

-- ---------------------------------------------------------------------------
-- 5. Menu Items & Product Recommendations
-- ---------------------------------------------------------------------------
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.establishments(id) on delete cascade,
  section_name text not null default 'Principais',
  name text not null,
  description text,
  price numeric(10,2) not null check (price >= 0),
  promo_price numeric(10,2) check (promo_price is null or promo_price >= 0),
  image_url text,
  is_recommended boolean not null default false,
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists menu_items_est_id_idx on public.menu_items (establishment_id, sort_order);
create index if not exists menu_items_recommended_idx on public.menu_items (is_recommended, is_available);

alter table public.menu_items enable row level security;

create policy "menu_items_public_select"
  on public.menu_items for select
  to anon, authenticated
  using (
    is_available = true
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

create policy "menu_items_admin_all"
  on public.menu_items for all
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

-- ---------------------------------------------------------------------------
-- 6. Animated & Static Banners
-- ---------------------------------------------------------------------------
create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null,
  badge_text text,
  image_url text not null,
  bg_gradient text not null default 'linear-gradient(135deg, #FF5A1F 0%, #E11D48 100%)',
  animation_style text not null default 'pulse-glow' check (animation_style in ('none', 'pulse-glow', 'gradient-shift', 'float')),
  cta_label text not null default 'Explorar',
  target_type text not null default 'category' check (target_type in ('establishment', 'category', 'url', 'ai')),
  target_value text not null,
  placement text not null default 'hero' check (placement in ('hero', 'mid_feed')),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists banners_active_placement_idx on public.banners (is_active, placement, sort_order);

alter table public.banners enable row level security;

create policy "banners_public_select"
  on public.banners for select
  to anon, authenticated
  using (
    is_active = true
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

create policy "banners_admin_all"
  on public.banners for all
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

-- ---------------------------------------------------------------------------
-- 7. Local Events
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid references public.establishments(id) on delete set null,
  title text not null,
  description text not null,
  image_url text not null,
  event_date timestamptz not null,
  end_date timestamptz,
  price_label text not null default 'Entrada Gratuita',
  is_featured boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists events_establishment_id_idx on public.events (establishment_id);
create index if not exists events_active_date_idx on public.events (is_active, event_date);

alter table public.events enable row level security;

create policy "events_public_select"
  on public.events for select
  to anon, authenticated
  using (
    is_active = true
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

create policy "events_admin_all"
  on public.events for all
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

-- ---------------------------------------------------------------------------
-- 8. Favorites
-- ---------------------------------------------------------------------------
create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  establishment_id uuid not null references public.establishments(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, establishment_id)
);

create index if not exists favorites_est_id_idx on public.favorites (establishment_id);

alter table public.favorites enable row level security;

create policy "favorites_select_own"
  on public.favorites for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "favorites_insert_own"
  on public.favorites for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "favorites_delete_own"
  on public.favorites for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- 9. Reviews & Rating Aggregation
-- ---------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.establishments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null,
  rating smallint not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 2 and 600),
  is_approved boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (establishment_id, user_id)
);

create index if not exists reviews_est_id_idx on public.reviews (establishment_id, is_approved, created_at desc);
create index if not exists reviews_user_id_idx on public.reviews (user_id);

alter table public.reviews enable row level security;

create policy "reviews_public_select"
  on public.reviews for select
  to anon, authenticated
  using (
    is_approved = true
    or (select auth.uid()) = user_id
    or exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
  );

create policy "reviews_insert_own"
  on public.reviews for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "reviews_update_own_or_admin"
  on public.reviews for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
  )
  with check (
    (select auth.uid()) = user_id
    or exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
  );

create policy "reviews_delete_own_or_admin"
  on public.reviews for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
  );

create or replace function public.refresh_establishment_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_est_id uuid;
begin
  v_est_id := coalesce(new.establishment_id, old.establishment_id);
  update public.establishments
  set
    avg_rating = coalesce((
      select round(avg(r.rating)::numeric, 2)
      from public.reviews r
      where r.establishment_id = v_est_id and r.is_approved = true
    ), 4.80),
    review_count = (
      select count(*)::integer
      from public.reviews r
      where r.establishment_id = v_est_id and r.is_approved = true
    ),
    updated_at = now()
  where id = v_est_id;
  return null;
end;
$$;

revoke execute on function public.refresh_establishment_rating() from public, anon, authenticated;

create or replace trigger reviews_rating_sync
  after insert or update or delete on public.reviews
  for each row execute function public.refresh_establishment_rating();

-- ---------------------------------------------------------------------------
-- 10. Local Neighborhood Chat
-- ---------------------------------------------------------------------------
create table if not exists public.community_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  author_name text not null,
  neighborhood text not null default 'Centro',
  establishment_id uuid references public.establishments(id) on delete set null,
  message text not null check (char_length(message) between 1 and 500),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists community_messages_neighborhood_idx on public.community_messages (neighborhood, created_at desc);
create index if not exists community_messages_user_id_idx on public.community_messages (user_id);
create index if not exists community_messages_est_id_idx on public.community_messages (establishment_id);

alter table public.community_messages enable row level security;

create policy "community_messages_public_select"
  on public.community_messages for select
  to anon, authenticated
  using (
    is_hidden = false
    or exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
  );

create policy "community_messages_insert_auth"
  on public.community_messages for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "community_messages_admin_update"
  on public.community_messages for update
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

-- ---------------------------------------------------------------------------
-- 11. Non-Invasive Ad Placements (Google AdSense & Partners)
-- ---------------------------------------------------------------------------
create table if not exists public.ad_placements (
  id uuid primary key default gen_random_uuid(),
  slot_key text not null unique,
  title text not null,
  subtitle text,
  ad_type text not null default 'google_adsense' check (ad_type in ('google_adsense', 'partner_banner')),
  adsense_client_id text,
  adsense_slot_id text,
  banner_image_url text,
  target_url text,
  sponsor_name text,
  placement text not null default 'ads_tab' check (placement in ('home_strip', 'ads_tab', 'footer_strip')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ad_placements_active_idx on public.ad_placements (is_active, placement);

alter table public.ad_placements enable row level security;

create policy "ad_placements_public_select"
  on public.ad_placements for select
  to anon, authenticated
  using (
    is_active = true
    or exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
  );

create policy "ad_placements_admin_all"
  on public.ad_placements for all
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

-- ---------------------------------------------------------------------------
-- 12. AI Settings (Model-Agnostic BKO Configuration)
-- ---------------------------------------------------------------------------
create table if not exists public.ai_settings (
  id uuid primary key default gen_random_uuid(),
  singleton_key text not null unique default 'default' check (singleton_key = 'default'),
  provider text not null default 'google',
  model text not null default 'gemini-2.5-flash-lite',
  temperature numeric(3,2) not null default 0.50 check (temperature >= 0 and temperature <= 1.5),
  max_tokens integer not null default 450 check (max_tokens between 64 and 2048),
  system_prompt text not null,
  is_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.ai_settings enable row level security;

create policy "ai_settings_admin_all"
  on public.ai_settings for all
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

-- ---------------------------------------------------------------------------
-- 13. SQL RPCs (Nearby Haversine Search & WhatsApp Click Counter)
-- ---------------------------------------------------------------------------
create or replace function public.get_nearby_establishments(
  p_lat double precision,
  p_lng double precision,
  p_radius_km double precision default 15,
  p_category_slug text default null
)
returns table (
  id uuid,
  category_id uuid,
  name text,
  slug text,
  establishment_type text,
  short_description text,
  whatsapp_number text,
  address_line text,
  neighborhood text,
  city text,
  latitude double precision,
  longitude double precision,
  opening_hours jsonb,
  cover_image_url text,
  price_tier smallint,
  avg_rating numeric,
  review_count integer,
  is_featured boolean,
  is_daily_pick boolean,
  distance_km double precision
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    e.id,
    e.category_id,
    e.name,
    e.slug,
    e.establishment_type,
    e.short_description,
    e.whatsapp_number,
    e.address_line,
    e.neighborhood,
    e.city,
    e.latitude,
    e.longitude,
    e.opening_hours,
    e.cover_image_url,
    e.price_tier,
    e.avg_rating,
    e.review_count,
    e.is_featured,
    e.is_daily_pick,
    (
      6371 * acos(
        least(1.0, greatest(-1.0,
          cos(radians(p_lat)) * cos(radians(e.latitude)) *
          cos(radians(e.longitude) - radians(p_lng)) +
          sin(radians(p_lat)) * sin(radians(e.latitude))
        ))
      )
    ) as distance_km
  from public.establishments e
  left join public.categories c on c.id = e.category_id
  where e.is_active = true
    and (p_category_slug is null or c.slug = p_category_slug)
    and (
      6371 * acos(
        least(1.0, greatest(-1.0,
          cos(radians(p_lat)) * cos(radians(e.latitude)) *
          cos(radians(e.longitude) - radians(p_lng)) +
          sin(radians(p_lat)) * sin(radians(e.latitude))
        ))
      )
    ) <= p_radius_km
  order by distance_km asc, e.avg_rating desc;
$$;

grant execute on function public.get_nearby_establishments(double precision, double precision, double precision, text) to anon, authenticated;

create or replace function public.increment_whatsapp_click(p_establishment_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.establishments
  set whatsapp_clicks = whatsapp_clicks + 1
  where id = p_establishment_id and is_active = true;
$$;

grant execute on function public.increment_whatsapp_click(uuid) to anon, authenticated;
