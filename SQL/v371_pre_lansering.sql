-- STUDIO v371. Retain original row IDs, statuses and dates.
begin;
alter table public.utveckling add column if not exists pre_lansering_namn text;
-- On first installation, transfer existing rows to the new view.
-- New rows require explicit copying. Reruns never reactivate rows.
do $migration$
begin
 if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='utveckling' and column_name='visa_pre_lansering') then
   alter table public.utveckling add column if not exists visa_pre_lansering boolean not null default false;
   update public.utveckling set visa_pre_lansering=true,
     pre_lansering_namn=coalesce(nullif(btrim(pre_lansering_namn),''),produktide);
 end if;
end $migration$;
grant select (pre_lansering_namn,visa_pre_lansering), update (pre_lansering_namn,visa_pre_lansering) on public.utveckling to authenticated;
-- Existing utveckling row-level policies continue to apply.
commit;
