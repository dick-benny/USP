-- STUDIO v377: Latest ERD in Pre Vision. Existing fields are unchanged.
begin;
alter table public.pre_dev add column if not exists latest_erd text not null default 'gray' check (latest_erd in ('gray','yellow','green','red'));
alter table public.pre_dev add column if not exists latest_erd_slut_datum date;
grant select (latest_erd,latest_erd_slut_datum), insert (latest_erd,latest_erd_slut_datum), update (latest_erd,latest_erd_slut_datum) on public.pre_dev to authenticated;
commit;
