-- v356: company colleagues only. Existing schedule and leave records are preserved.
begin;
-- Siri's UUID was provided when her Planning profile was created.
update public.planning_users set full_name='Siri Nyström'
where id='486cb13f-795e-4af7-bdb7-445d21d4738b'::uuid
  and lower(btrim(email)) like '%@cappelendimyr.com';
create or replace function public.planning_schedule_read(p_monday date)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a uuid; people jsonb; days jsonb; leaves jsonb; requests jsonb;
begin
 if not public.planning_lists_access(false) or not exists(select 1 from public.planning_users colleague where colleague.id=auth.uid() and lower(btrim(colleague.email)) like '%@cappelendimyr.com') then raise exception 'Du saknar behörighet'; end if;
 if p_monday is null or extract(isodow from p_monday)<>1 then raise exception 'Ogiltig vecka'; end if;
 select approver_id into a from public.planning_schedule_config where id=true;
 select coalesce(jsonb_agg(jsonb_build_object('id',u.id,'name',coalesce(nullif(to_jsonb(u)->>'full_name',''),nullif(to_jsonb(u)->>'initials',''),to_jsonb(u)->>'email'),'initials',to_jsonb(u)->>'initials') order by coalesce(to_jsonb(u)->>'full_name',to_jsonb(u)->>'initials')), '[]')
 into people from public.planning_users u where coalesce(to_jsonb(u)->>'is_active','true')<>'false' and lower(btrim(u.email)) like '%@cappelendimyr.com';
 select coalesce(jsonb_agg(to_jsonb(d)),'[]') into days from public.planning_schedule_days d where exists(select 1 from public.planning_users u where u.id=d.user_id and lower(btrim(u.email)) like '%@cappelendimyr.com') and day between p_monday and p_monday+4;
 select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'user_id',r.user_id,'start_date',r.start_date,'end_date',r.end_date,'status',r.status)),'[]')
 into leaves from public.planning_leave_requests r where exists(select 1 from public.planning_users u where u.id=r.user_id and lower(btrim(u.email)) like '%@cappelendimyr.com') and status in ('pending','approved') and start_date<=p_monday+4 and end_date>=p_monday;
 select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc),'[]') into requests from public.planning_leave_requests r where (r.user_id=auth.uid() or a=auth.uid()) and exists(select 1 from public.planning_users u where u.id=r.user_id and lower(btrim(u.email)) like '%@cappelendimyr.com');
 return jsonb_build_object('people',people,'days',days,'leaves',leaves,'requests',requests,'approver_id',a,'user_id',auth.uid(),'is_admin',public.planning_lists_access(true));
end $$;

create or replace function public.planning_schedule_set_day(p_user_id uuid,p_day date,p_status text,p_expected text)
returns void language plpgsql security definer set search_path='' as $$
declare previous text;
begin
 if not public.planning_lists_access(false) or not exists(select 1 from public.planning_users colleague where colleague.id=auth.uid() and lower(btrim(colleague.email)) like '%@cappelendimyr.com') or (p_user_id is distinct from auth.uid() and not public.planning_lists_access(true) and not exists(select 1 from public.planning_schedule_config where approver_id=auth.uid())) then raise exception 'Du får bara ändra dina egna dagar'; end if;
 if p_day is null or extract(isodow from p_day)>5 or p_status is null or p_status not in ('office','off','remote') then raise exception 'Ogiltig dag eller status'; end if;
 if not exists(select 1 from public.planning_users u where id=p_user_id and lower(btrim(u.email)) like '%@cappelendimyr.com' and coalesce(to_jsonb(u)->>'is_active','true')<>'false') then raise exception 'Användaren är inte aktiv'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text,355));
 if exists(select 1 from public.planning_leave_requests where user_id=p_user_id and status in ('pending','approved') and p_day between start_date and end_date) then raise exception 'Dagen ingår i en semesterperiod. Öppna ansökan istället.'; end if;
 select status into previous from public.planning_schedule_days where user_id=p_user_id and day=p_day;
 if coalesce(previous,'office') is distinct from p_expected then raise exception 'Dagen har ändrats av någon annan. Ladda om och försök igen.'; end if;
 insert into public.planning_schedule_days(user_id,day,status) values(p_user_id,p_day,p_status)
 on conflict(user_id,day) do update set status=excluded.status,updated_at=now();
end $$;

create or replace function public.planning_leave_apply(p_start date,p_end date,p_comment text default '')
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if not public.planning_lists_access(false) or not exists(select 1 from public.planning_users colleague where colleague.id=auth.uid() and lower(btrim(colleague.email)) like '%@cappelendimyr.com') then raise exception 'Du saknar behörighet'; end if;
 if not exists(select 1 from public.planning_schedule_config where approver_id is not null) then raise exception 'Semesteransvarig är inte vald ännu'; end if;
 if p_start is null or p_end is null or p_end<p_start or p_end-p_start>366 then raise exception 'Välj ett giltigt intervall, högst ett år'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text,355));
 if exists(select 1 from public.planning_leave_requests where user_id=auth.uid() and status in ('pending','approved') and start_date<=p_end and end_date>=p_start) then raise exception 'Perioden överlappar en befintlig semesteransökan'; end if;
 if not exists(select 1 from pg_catalog.generate_series(p_start::timestamp,p_end::timestamp,interval '1 day') d where extract(isodow from d)<=5 and not exists(select 1 from public.planning_schedule_days s where s.user_id=auth.uid() and s.day=d::date and s.status='off')) then raise exception 'Perioden innehåller inga arbetsdagar'; end if;
 insert into public.planning_leave_requests(user_id,start_date,end_date,comment) values(auth.uid(),p_start,p_end,coalesce(p_comment,'')) returning id into result;
 return result;
end $$;

create or replace function public.planning_leave_action(p_id uuid,p_action text,p_comment text default '')
returns void language plpgsql security definer set search_path='' as $$
declare r public.planning_leave_requests; a uuid; owner_id uuid;
begin
 if not public.planning_lists_access(false) or not exists(select 1 from public.planning_users colleague where colleague.id=auth.uid() and lower(btrim(colleague.email)) like '%@cappelendimyr.com') then raise exception 'Du saknar behörighet'; end if;
 select user_id into owner_id from public.planning_leave_requests where id=p_id;
 if owner_id is null then raise exception 'Ansökan finns inte'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(owner_id::text,355));
 select * into r from public.planning_leave_requests where id=p_id for update;
 select approver_id into a from public.planning_schedule_config where id=true;
 if p_action='cancel' then
   if r.user_id is distinct from auth.uid() and a is distinct from auth.uid() then raise exception 'Du får inte återkalla denna ansökan'; end if;
   if r.status='approved' and a is distinct from auth.uid() then raise exception 'Kontakta semesteransvarig för att återkalla godkänd semester'; end if;
   if r.status not in ('pending','approved') then raise exception 'Ansökan är redan avslutad'; end if;
   update public.planning_leave_requests set status='cancelled' where id=p_id;
 elsif p_action in ('approve','reject') then
   if a is distinct from auth.uid() then raise exception 'Endast semesteransvarig kan fatta beslut'; end if;
   if r.status<>'pending' then raise exception 'Ansökan har redan behandlats. Ladda om.'; end if;
   update public.planning_leave_requests set status=case when p_action='approve' then 'approved' else 'rejected' end,decision_comment=coalesce(p_comment,''),decided_by=auth.uid(),decided_at=now() where id=p_id;
 else raise exception 'Okänd åtgärd'; end if;
end $$;
revoke all on function public.planning_schedule_read(date),public.planning_schedule_set_day(uuid,date,text,text),public.planning_leave_apply(date,date,text),public.planning_leave_action(uuid,text,text) from public,anon;
grant execute on function public.planning_schedule_read(date),public.planning_schedule_set_day(uuid,date,text,text),public.planning_leave_apply(date,date,text),public.planning_leave_action(uuid,text,text) to authenticated;
commit;
notify pgrst,'reload schema';
