-- STUDIO v378: ERD stages in Pre Follow Up.
begin;
alter table public.utveckling add column if not exists latest_erd_sample text not null default 'gray' check (latest_erd_sample in ('gray','yellow','green','red'));
alter table public.utveckling add column if not exists latest_erd_sample_slut_datum date;
alter table public.utveckling add column if not exists latest_erd_fotoprov text not null default 'gray' check (latest_erd_fotoprov in ('gray','yellow','green','red'));
alter table public.utveckling add column if not exists latest_erd_fotoprov_slut_datum date;
grant select (latest_erd_sample,latest_erd_sample_slut_datum,latest_erd_fotoprov,latest_erd_fotoprov_slut_datum), insert (latest_erd_sample,latest_erd_sample_slut_datum,latest_erd_fotoprov,latest_erd_fotoprov_slut_datum), update (latest_erd_sample,latest_erd_sample_slut_datum,latest_erd_fotoprov,latest_erd_fotoprov_slut_datum) on public.utveckling to authenticated;
commit;
