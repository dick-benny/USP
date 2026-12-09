-- v370: prevent changes to past day statuses, including admin.
begin;
create or replace function public.planning_schedule_set_day(p_user_id uuid,p_day date,p_status text,p_expected text)
returns void language plpgsql security definer set search_path='' as $$
declare previous text;
begin
 if not public.planning_lists_access(false) or not exists(select 1 from public.planning_users colleague where colleague.id=auth.uid() and lower(btrim(colleague.email)) like '%@cappelendimyr.com') or (p_user_id is distinct from auth.uid() and not public.planning_lists_access(true) and not exists(select 1 from public.planning_schedule_config where approver_id=auth.uid())) then raise exception 'Du får bara ändra dina egna dagar'; end if;
 if p_day < (statement_timestamp() at time zone 'Europe/Stockholm')::date then raise exception 'Passerade dagar kan inte ändras'; end if;
 if p_day is null or extract(isodow from p_day)>5 or p_status is null or p_status not in ('office','off','remote') then raise exception 'Ogiltig dag eller status'; end if;
 if not exists(select 1 from public.planning_users u where id=p_user_id and lower(btrim(u.email)) like '%@cappelendimyr.com' and coalesce(to_jsonb(u)->>'is_active','true')<>'false') then raise exception 'Användaren är inte aktiv'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text,355));
 if exists(select 1 from public.planning_leave_requests where user_id=p_user_id and status in ('pending','approved') and p_day between start_date and end_date) then raise exception 'Dagen ingår i en semesterperiod. Öppna ansökan istället.'; end if;
 select status into previous from public.planning_schedule_days where user_id=p_user_id and day=p_day;
 if coalesce(previous,'office') is distinct from p_expected then raise exception 'Dagen har ändrats av någon annan. Ladda om och försök igen.'; end if;
 insert into public.planning_schedule_days(user_id,day,status) values(p_user_id,p_day,p_status)
 on conflict(user_id,day) do update set status=excluded.status,updated_at=now();
end $$;


revoke all on function public.planning_schedule_set_day(uuid,date,text,text) from public,anon;
grant execute on function public.planning_schedule_set_day(uuid,date,text,text) to authenticated;
commit;
