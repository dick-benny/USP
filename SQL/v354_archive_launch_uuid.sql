-- Preserve legacy numeric archive IDs. UUID source IDs get a separate column.
begin;
alter table public.planning_archive add column if not exists source_row_uuid uuid;
alter table public.planning_archive alter column source_row_id drop not null;
grant select (source_row_uuid), insert (source_row_uuid) on public.planning_archive to authenticated;
create index if not exists planning_archive_source_uuid_idx
  on public.planning_archive(source_table,source_row_uuid) where source_row_uuid is not null;

create or replace function public.planning_archive_launch_row(
  p_row_id uuid, p_archive_reason text default 'archived', p_note text default null
) returns void language plpgsql security invoker set search_path='' as $$
declare snapshot jsonb; removed integer;
begin
  if not public.planning_lists_access(false) then raise exception 'Du saknar behörighet'; end if;
  select to_jsonb(r) into snapshot from public.lanseringsplan r
    where r.id::text=p_row_id::text for update;
  if snapshot is null then raise exception 'Raden finns inte eller kan inte öppnas. Ladda om sidan.'; end if;
  insert into public.planning_archive
    (source_table,source_row_id,source_row_uuid,payload_json,archive_reason,note)
  values ('lanseringsplan',null,p_row_id,snapshot,coalesce(p_archive_reason,'archived'),p_note);
  delete from public.lanseringsplan where id::text=p_row_id::text;
  get diagnostics removed = row_count;
  if removed<>1 then raise exception 'Arkiveringen avbröts: raden kunde inte tas bort.'; end if;
end $$;
revoke all on function public.planning_archive_launch_row(uuid,text,text) from public,anon;
grant execute on function public.planning_archive_launch_row(uuid,text,text) to authenticated;
commit;
notify pgrst,'reload schema';
