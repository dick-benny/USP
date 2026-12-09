-- v431: pre-launch warehouse stages. Existing photo sample fields reused.
begin;
alter table public.utveckling add column if not exists latest_erd_lager text default 'gray';
alter table public.utveckling add column if not exists latest_erd_lager_slut_datum date;
alter table public.utveckling add column if not exists pre_lansering_lager text default 'gray';
alter table public.utveckling add column if not exists pre_lansering_lager_slut_datum date;
alter table public.collection_follow_up_2 add column if not exists latest_erd_lager text default 'gray';
alter table public.collection_follow_up_2 add column if not exists latest_erd_lager_slut_datum date;
alter table public.collection_follow_up_2 add column if not exists pre_lansering_lager text default 'gray';
alter table public.collection_follow_up_2 add column if not exists pre_lansering_lager_slut_datum date;
grant select(latest_erd_lager,latest_erd_lager_slut_datum,pre_lansering_lager,pre_lansering_lager_slut_datum),insert(latest_erd_lager,latest_erd_lager_slut_datum,pre_lansering_lager,pre_lansering_lager_slut_datum),update(latest_erd_lager,latest_erd_lager_slut_datum,pre_lansering_lager,pre_lansering_lager_slut_datum) on public.utveckling,public.collection_follow_up_2 to authenticated;
commit;
