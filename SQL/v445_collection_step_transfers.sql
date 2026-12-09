-- v445: names on both transfers; existing destination means no changes.
begin;
alter table public.utveckling add column if not exists follow_up_completed boolean not null default false;
alter table public.collection_follow_up_2 add column if not exists follow_up_completed boolean not null default false;
grant insert(follow_up_completed,visa_pre_lansering,pre_lansering_namn,price_meeting,price_meeting_slut_datum,pre_lansering_anteckningar,latest_erd_small_sample,latest_erd_small_sample_slut_datum),select(follow_up_completed),update(follow_up_completed) on public.utveckling to authenticated;
create or replace function public.planning_move_collection_step(p_source text,p_id text,p_name text default null)
returns void language plpgsql security invoker set search_path='' as $move$
declare src jsonb; dst jsonb; payload jsonb; affected integer;
begin
 if not public.planning_lists_access(false) then raise exception 'Behörighet saknas.'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('collection-step:'||p_id,0));
 if nullif(btrim(p_name),'') is null then raise exception 'Ange ett produktnamn.'; end if;
 if p_source='UTVECKLING' then
  select to_jsonb(t) into src from public.utveckling t where id::text=p_id for update;
  if src is null then raise exception 'Ursprungsraden finns inte längre. Ladda om vyn.'; end if;
  if coalesce((src->>'visa_pre_lansering')::boolean,false) then raise exception 'Raden finns redan i Price Meeting. Ingen flytt gjordes.'; end if;
  select to_jsonb(t) into dst from public.collection_follow_up_2 t where id::text=p_id for update;
  if dst is not null then
   raise exception using errcode='P2001', message='Produkten finns redan i Collection Follow Up 2. Ingen ändring gjordes.';
  end if;
  payload=src||jsonb_build_object('produktide',btrim(p_name));
  insert into public.collection_follow_up_2 select (jsonb_populate_record(null::public.collection_follow_up_2,payload)).*;
  delete from public.utveckling where id::text=p_id;
 elsif p_source='FOLLOW UP 2' then
  if nullif(btrim(p_name),'') is null then raise exception 'Ange ett namn för Price Meeting.'; end if;
  select to_jsonb(t) into src from public.collection_follow_up_2 t where id::text=p_id for update;
  if src is null then raise exception 'Ursprungsraden finns inte längre. Ladda om vyn.'; end if;
  select to_jsonb(t) into dst from public.utveckling t where id::text=p_id for update;
  if dst is not null then
   if coalesce((dst->>'visa_pre_lansering')::boolean,false) then
    raise exception using errcode='P2001', message='Produkten finns redan i Collection Price. Ingen ändring gjordes.';
   end if;
   raise exception 'Produkten finns fortfarande i Collection Follow Up 1. Ingen ändring gjordes.';
  end if;
  payload=src||jsonb_build_object('visa_pre_lansering',true,'pre_lansering_namn',btrim(p_name),'follow_up_completed',true);
  insert into public.utveckling select (jsonb_populate_record(null::public.utveckling,payload)).*;
  delete from public.collection_follow_up_2 where id::text=p_id;
 else raise exception 'Okänt produktsteg.';
 end if;
 get diagnostics affected=row_count;
 if affected<>1 then raise exception 'Ursprungsraden kunde inte tas bort. Flytten har återställts.'; end if;
end;
$move$;
revoke all on function public.planning_move_collection_step(text,text,text) from public,anon;
grant execute on function public.planning_move_collection_step(text,text,text) to authenticated;
commit;
