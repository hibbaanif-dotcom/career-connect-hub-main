-- Safe helper browse surface for public helper discovery.
drop view if exists public.helper_browse_profiles;
create view public.helper_browse_profiles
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

grant select on public.helper_browse_profiles to authenticated;

-- Helper browsing now goes through helper_browse_profiles instead of exposing
-- profile rows directly to all authenticated users.
drop policy if exists "read helper profiles for browsing" on public.profiles;
drop policy if exists "all authenticated read helper profiles" on public.helper_profiles;

create policy "helper read own helper profile" on public.helper_profiles
  for select to authenticated using (profile_id = public.current_profile_id());

-- Keep the DB as source of truth for request safety checks.
create unique index if not exists requests_unique_active_per_pair
  on public.requests (seeker_profile_id, helper_profile_id)
  where status in ('pending', 'accepted');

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

drop trigger if exists requests_validate_insert on public.requests;
create trigger requests_validate_insert
  before insert on public.requests
  for each row execute function public.validate_request_insert();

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

drop trigger if exists requests_lock_non_status on public.requests;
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

drop policy if exists "helper update incoming request status" on public.requests;
create policy "helper update incoming request status" on public.requests
  for update to authenticated using (helper_profile_id = public.current_helper_profile_id())
  with check (helper_profile_id = public.current_helper_profile_id());

revoke execute on function public.validate_request_insert() from public, anon, authenticated;
revoke execute on function public.requests_lock_non_status_updates() from public, anon, authenticated;
revoke execute on function public.helper_recent_request_count(uuid) from public, anon;
revoke execute on function public.update_request_status(uuid, text) from public, anon;
grant execute on function public.helper_recent_request_count(uuid) to authenticated;
grant execute on function public.update_request_status(uuid, text) to authenticated;
