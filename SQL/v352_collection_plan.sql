-- Repeatable, additive. Existing Collections (including a fourth row) are preserved.
begin;
create or replace function public.collection_plan_limit_three()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(352,1);
  if (select count(*) from public.planning_collection_plan)>=3 then
    raise exception 'Max tre Collections kan visas. Ta bort en Collection innan du skapar en ny.';
  end if;
  return new;
end $$;
drop trigger if exists collection_plan_limit_three on public.planning_collection_plan;
create trigger collection_plan_limit_three before insert on public.planning_collection_plan
for each row execute function public.collection_plan_limit_three();

-- A single transaction removes only the confirmed Collection and its items.
-- SECURITY INVOKER retains the existing RLS and active-user permissions.
create or replace function public.planning_delete_collection_plan(
  p_collection_id uuid, p_meetings integer, p_activities integer
) returns void language plpgsql security invoker set search_path='' as $$
declare meetings integer; activities integer;
begin
  if not public.planning_lists_access(false) then raise exception 'Du saknar behörighet'; end if;
  perform id from public.planning_collection_plan where id=p_collection_id for update;
  if not found then raise exception 'Collection finns inte eller kan inte öppnas. Ladda om sidan.'; end if;
  select count(*) filter(where kind='meeting'), count(*) filter(where kind='activity')
  into meetings,activities from public.planning_collection_plan_items where collection_id=p_collection_id;
  if p_meetings is null or p_activities is null or meetings<>p_meetings or activities<>p_activities then
    raise exception 'Innehållet har ändrats. Ladda om sidan och bekräfta borttagningen igen.';
  end if;
  delete from public.planning_collection_plan_items where collection_id=p_collection_id;
  delete from public.planning_collection_plan where id=p_collection_id;
end $$;
revoke all on function public.planning_delete_collection_plan(uuid,integer,integer) from public,anon;
grant execute on function public.planning_delete_collection_plan(uuid,integer,integer) to authenticated;
revoke all on function public.collection_plan_limit_three() from public,anon,authenticated;
commit;
notify pgrst,'reload schema';
