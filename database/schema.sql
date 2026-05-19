-- CareerBridge complete database setup.
-- Run this file against a fresh Supabase project, or run the SQL files in
-- supabase/migrations/ in chronological order.

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  full_name text,
  email text not null,
  user_type text not null check (user_type in ('seeker','helper')),
  location text,
  linkedin_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(auth_user_id)
);

create table public.seeker_profiles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  university text,
  degree text,
  graduation_year int,
  target_role text,
  target_industry text,
  skills text[] default '{}',
  help_needed text[] default '{}',
  cv_url text,
  profile_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(profile_id)
);

create table public.helper_profiles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  company text,
  job_title text,
  industry text,
  help_offered text[] default '{}',
  weekly_request_limit int not null default 3,
  availability_status text not null default 'Available' check (availability_status in ('Available','Paused','Full for this week')),
  verified_status boolean not null default false,
  profile_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(profile_id)
);

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  seeker_profile_id uuid not null references public.seeker_profiles(id) on delete cascade,
  helper_profile_id uuid not null references public.helper_profiles(id) on delete cascade,
  request_type text not null check (request_type in ('CV review','Company insight','Referral consideration')),
  target_role text,
  target_company text,
  interest_reason text,
  specific_help text,
  fit_reason text,
  cv_link text,
  message text,
  status text not null default 'pending' check (status in ('pending','accepted','rejected','completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.requests (seeker_profile_id);
create index on public.requests (helper_profile_id);
create index on public.helper_profiles (profile_id);
create index on public.seeker_profiles (profile_id);

create unique index if not exists requests_unique_active_per_pair
  on public.requests (seeker_profile_id, helper_profile_id)
  where status in ('pending', 'accepted');

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger seeker_profiles_updated_at before update on public.seeker_profiles
  for each row execute function public.set_updated_at();
create trigger helper_profiles_updated_at before update on public.helper_profiles
  for each row execute function public.set_updated_at();
create trigger requests_updated_at before update on public.requests
  for each row execute function public.set_updated_at();

-- Helpers (security definer) to avoid recursive RLS
create or replace function public.current_profile_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.profiles where auth_user_id = auth.uid() limit 1;
$$;

create or replace function public.current_seeker_profile_id()
returns uuid language sql stable security definer set search_path = public as $$
  select sp.id from public.seeker_profiles sp
  join public.profiles p on p.id = sp.profile_id
  where p.auth_user_id = auth.uid() limit 1;
$$;

create or replace function public.current_helper_profile_id()
returns uuid language sql stable security definer set search_path = public as $$
  select hp.id from public.helper_profiles hp
  join public.profiles p on p.id = hp.profile_id
  where p.auth_user_id = auth.uid() limit 1;
$$;

-- Safe public helper browse surface. This intentionally excludes profile IDs,
-- auth user IDs, emails, timestamps, and other private/internal fields.
create or replace view public.helper_browse_profiles
with (security_barrier = true)
as
select
  hp.id as helper_profile_id,
  p.full_name,
  p.location,
  p.linkedin_url,
  hp.company,
  hp.job_title,
  hp.industry,
  hp.help_offered,
  hp.weekly_request_limit,
  hp.availability_status,
  hp.verified_status,
  hp.profile_complete
from public.helper_profiles hp
join public.profiles p on p.id = hp.profile_id
where hp.profile_complete = true
  and p.user_type = 'helper';

-- Validate inserts against helper state, weekly limit, and offered help types
create or replace function public.validate_request_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  hp public.helper_profiles%rowtype;
  recent_count int;
begin
  select * into hp from public.helper_profiles where id = new.helper_profile_id;
  if not found then
    raise exception 'This helper profile is not available.' using errcode = 'P0001';
  end if;

  if not hp.profile_complete then
    raise exception 'This helper profile is not available.' using errcode = 'P0001';
  end if;

  if hp.availability_status <> 'Available' then
    raise exception 'This helper profile is not available.' using errcode = 'P0001';
  end if;

  if coalesce(array_length(hp.help_offered, 1), 0) = 0
     or not (new.request_type = any (hp.help_offered)) then
    raise exception 'This helper does not offer that type of help.' using errcode = 'P0001';
  end if;

  select count(*) into recent_count
  from public.requests
  where helper_profile_id = new.helper_profile_id
    and created_at >= now() - interval '7 days';

  if recent_count >= hp.weekly_request_limit then
    raise exception 'This helper has reached their weekly request limit.' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

create trigger requests_validate_insert
  before insert on public.requests
  for each row execute function public.validate_request_insert();

-- Lock everything except status on update.
create or replace function public.requests_lock_non_status_updates()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.seeker_profile_id is distinct from old.seeker_profile_id
    or new.helper_profile_id is distinct from old.helper_profile_id
    or new.request_type is distinct from old.request_type
    or new.target_role is distinct from old.target_role
    or new.target_company is distinct from old.target_company
    or new.interest_reason is distinct from old.interest_reason
    or new.specific_help is distinct from old.specific_help
    or new.fit_reason is distinct from old.fit_reason
    or new.cv_link is distinct from old.cv_link
    or new.message is distinct from old.message
    or new.created_at is distinct from old.created_at
  then
    raise exception 'Only the request status can be updated after creation.' using errcode = 'P0001';
  end if;

  if new.status not in ('pending','accepted','rejected','completed') then
    raise exception 'Invalid status value.' using errcode = 'P0001';
  end if;

  new.updated_at = now();
  return new;
end;
$$;

create trigger requests_lock_non_status
  before update on public.requests
  for each row execute function public.requests_lock_non_status_updates();

create or replace function public.helper_recent_request_count(p_helper_profile_id uuid)
returns int
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int
  from public.requests
  where helper_profile_id = p_helper_profile_id
    and created_at >= now() - interval '7 days';
$$;

create or replace function public.update_request_status(p_request_id uuid, p_status text)
returns public.requests
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_request public.requests%rowtype;
begin
  if p_status not in ('pending','accepted','rejected','completed') then
    raise exception 'Invalid status value.' using errcode = 'P0001';
  end if;

  update public.requests
  set status = p_status
  where id = p_request_id
    and helper_profile_id = public.current_helper_profile_id()
  returning * into updated_request;

  if not found then
    raise exception 'Request not found.' using errcode = 'P0001';
  end if;

  return updated_request;
end;
$$;

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.seeker_profiles enable row level security;
alter table public.helper_profiles enable row level security;
alter table public.requests enable row level security;

-- profiles policies
create policy "users insert own profile" on public.profiles
  for insert to authenticated with check (auth_user_id = auth.uid());
create policy "users read own profile" on public.profiles
  for select to authenticated using (auth_user_id = auth.uid());
create policy "users update own profile" on public.profiles
  for update to authenticated using (auth_user_id = auth.uid());
create policy "helpers read seeker profile rows for incoming requests" on public.profiles
  for select to authenticated using (
    user_type = 'seeker' and exists (
      select 1 from public.seeker_profiles sp
      join public.requests r on r.seeker_profile_id = sp.id
      where sp.profile_id = profiles.id
        and r.helper_profile_id = public.current_helper_profile_id()
    )
  );

-- seeker_profiles policies
create policy "seeker insert own seeker profile" on public.seeker_profiles
  for insert to authenticated with check (profile_id = public.current_profile_id());
create policy "seeker read own seeker profile" on public.seeker_profiles
  for select to authenticated using (profile_id = public.current_profile_id());
create policy "seeker update own seeker profile" on public.seeker_profiles
  for update to authenticated using (profile_id = public.current_profile_id());
create policy "helpers read seeker profiles for their incoming requests" on public.seeker_profiles
  for select to authenticated using (
    exists (
      select 1 from public.requests r
      where r.seeker_profile_id = seeker_profiles.id
        and r.helper_profile_id = public.current_helper_profile_id()
    )
  );

-- helper_profiles policies
create policy "helper insert own helper profile" on public.helper_profiles
  for insert to authenticated with check (profile_id = public.current_profile_id());
create policy "helper read own helper profile" on public.helper_profiles
  for select to authenticated using (profile_id = public.current_profile_id());
create policy "helper update own helper profile" on public.helper_profiles
  for update to authenticated using (profile_id = public.current_profile_id());

-- requests policies
create policy "seeker insert own request" on public.requests
  for insert to authenticated with check (seeker_profile_id = public.current_seeker_profile_id());
create policy "seeker read own requests" on public.requests
  for select to authenticated using (seeker_profile_id = public.current_seeker_profile_id());
create policy "helper read incoming requests" on public.requests
  for select to authenticated using (helper_profile_id = public.current_helper_profile_id());
create policy "helper update incoming request status" on public.requests
  for update to authenticated using (helper_profile_id = public.current_helper_profile_id())
  with check (helper_profile_id = public.current_helper_profile_id());

revoke execute on function public.current_profile_id() from public, anon;
revoke execute on function public.current_seeker_profile_id() from public, anon;
revoke execute on function public.current_helper_profile_id() from public, anon;
grant execute on function public.current_profile_id() to authenticated;
grant execute on function public.current_seeker_profile_id() to authenticated;
grant execute on function public.current_helper_profile_id() to authenticated;

grant select on public.helper_browse_profiles to authenticated;

revoke execute on function public.validate_request_insert() from public, anon, authenticated;
revoke execute on function public.requests_lock_non_status_updates() from public, anon, authenticated;
revoke execute on function public.helper_recent_request_count(uuid) from public, anon;
revoke execute on function public.update_request_status(uuid, text) from public, anon;
grant execute on function public.helper_recent_request_count(uuid) to authenticated;
grant execute on function public.update_request_status(uuid, text) to authenticated;
