-- v401: Independent, one-time copy. Original rows are never modified.
begin;
select pg_advisory_xact_lock(401001);
do $copy$
declare target_sequence text; source_sequence text; max_id bigint;
begin
 if to_regclass('public.collection_follow_up_2') is null then
  create table public.collection_follow_up_2 (like public.utveckling including all);
  insert into public.collection_follow_up_2 overriding system value select * from public.utveckling;
  target_sequence := pg_get_serial_sequence('public.collection_follow_up_2','id');
  source_sequence := pg_get_serial_sequence('public.utveckling','id');
  if target_sequence is not null then
   execute format('grant usage, select on sequence %s to authenticated',target_sequence);
   if target_sequence is distinct from source_sequence then
    select max(id)::bigint into max_id from public.collection_follow_up_2;
    if max_id is not null then perform setval(target_sequence::regclass,max_id,true); end if;
   end if;
  end if;
 end if;
end;
$copy$;
alter table public.collection_follow_up_2 enable row level security;
revoke all on public.collection_follow_up_2 from public,anon;
grant select,insert,update,delete on public.collection_follow_up_2 to authenticated;
drop policy if exists follow_up_2_access on public.collection_follow_up_2;
create policy follow_up_2_access on public.collection_follow_up_2 for all to authenticated
using(public.planning_lists_access(false)) with check(public.planning_lists_access(false));
commit;
