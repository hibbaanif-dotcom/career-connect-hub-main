
-- profiles table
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

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger seeker_profiles_updated_at before update on public.seeker_profiles for each row execute function public.set_updated_at();
create trigger helper_profiles_updated_at before update on public.helper_profiles for each row execute function public.set_updated_at();
create trigger requests_updated_at before update on public.requests for each row execute function public.set_updated_at();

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
-- Allow authenticated users to read profile rows for helpers (needed for browsing)
create policy "read helper profiles for browsing" on public.profiles
  for select to authenticated using (
    user_type = 'helper'
  );
-- Allow helpers to read seeker profile rows that have sent them a request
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
create policy "helper update own helper profile" on public.helper_profiles
  for update to authenticated using (profile_id = public.current_profile_id());
create policy "all authenticated read helper profiles" on public.helper_profiles
  for select to authenticated using (true);

-- requests policies
create policy "seeker insert own request" on public.requests
  for insert to authenticated with check (seeker_profile_id = public.current_seeker_profile_id());
create policy "seeker read own requests" on public.requests
  for select to authenticated using (seeker_profile_id = public.current_seeker_profile_id());
create policy "helper read incoming requests" on public.requests
  for select to authenticated using (helper_profile_id = public.current_helper_profile_id());
create policy "helper update incoming request status" on public.requests
  for update to authenticated using (helper_profile_id = public.current_helper_profile_id());
