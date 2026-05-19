
alter function public.set_updated_at() set search_path = public;

revoke execute on function public.current_profile_id() from public, anon;
revoke execute on function public.current_seeker_profile_id() from public, anon;
revoke execute on function public.current_helper_profile_id() from public, anon;
grant execute on function public.current_profile_id() to authenticated;
grant execute on function public.current_seeker_profile_id() to authenticated;
grant execute on function public.current_helper_profile_id() to authenticated;
