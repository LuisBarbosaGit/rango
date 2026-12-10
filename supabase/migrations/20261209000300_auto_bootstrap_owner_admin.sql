-- Auto-promote owner email to BKO admin upon signup while keeping all other signups as 'user'

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  v_role := case
    when lower(coalesce(new.email, '')) = 'luis.barbosa4256@gmail.com' then 'admin'
    else 'user'
  end;

  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)),
    v_role
  )
  on conflict (id) do update
    set role = case
      when lower(coalesce(new.email, '')) = 'luis.barbosa4256@gmail.com' then 'admin'
      else public.profiles.role
    end,
    updated_at = now();

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

update public.profiles p
set role = 'admin', updated_at = now()
from auth.users u
where p.id = u.id
  and lower(coalesce(u.email, '')) = 'luis.barbosa4256@gmail.com';
