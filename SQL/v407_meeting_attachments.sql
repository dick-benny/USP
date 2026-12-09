-- v407: private meeting attachments, one current reference per card.
begin;
alter table public.planning_collection_meetings add column if not exists attachment_path text;
alter table public.planning_collection_meetings add column if not exists attachment_name text;
alter table public.planning_collection_meetings add column if not exists attachment_type text;
grant select(attachment_path,attachment_name,attachment_type),update(attachment_path,attachment_name,attachment_type) on public.planning_collection_meetings to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('collection-meeting-files','collection-meeting-files',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict(id) do nothing;
drop policy if exists collection_meeting_file_read on storage.objects;
create policy collection_meeting_file_read on storage.objects for select to authenticated using(bucket_id='collection-meeting-files' and public.planning_lists_access(false));
drop policy if exists collection_meeting_file_insert on storage.objects;
create policy collection_meeting_file_insert on storage.objects for insert to authenticated with check(bucket_id='collection-meeting-files' and public.planning_lists_access(false) and exists(select 1 from public.planning_collection_meetings m where m.id::text=(storage.foldername(name))[1]));
drop policy if exists collection_meeting_file_delete on storage.objects;
create policy collection_meeting_file_delete on storage.objects for delete to authenticated using(bucket_id='collection-meeting-files' and public.planning_lists_access(false));
commit;
select to_regclass('public.planning_collection_meetings') is not null as tabell_finns,
exists(select 1 from storage.buckets where id='collection-meeting-files') as fillagring_skapad;
