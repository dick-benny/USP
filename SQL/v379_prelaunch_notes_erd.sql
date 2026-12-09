-- STUDIO v379: notes and Latest ERD small Sample in Pre Lansering.
begin;
alter table public.utveckling add column if not exists pre_lansering_anteckningar text not null default '';
alter table public.utveckling add column if not exists latest_erd_small_sample text not null default 'gray' check (latest_erd_small_sample in ('gray','yellow','green','red'));
alter table public.utveckling add column if not exists latest_erd_small_sample_slut_datum date;
grant select (pre_lansering_anteckningar,latest_erd_small_sample,latest_erd_small_sample_slut_datum), update (pre_lansering_anteckningar,latest_erd_small_sample,latest_erd_small_sample_slut_datum) on public.utveckling to authenticated;
commit;
