
-- Unique partial index: at most one active (pending or accepted) request per seeker/helper pair
create unique index if not exists requests_unique_active_per_pair
  on public.requests (seeker_profile_id, helper_profile_id)
  where status in ('pending', 'accepted');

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
     or not (new.request_type = ANY (hp.help_offered)) then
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

-- Lock everything except status (and updated_at) on update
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
