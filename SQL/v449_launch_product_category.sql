begin;
alter table public.lanseringsplan add column if not exists kategori text;
update public.lanseringsplan l set kategori=u.kategori from public.utveckling u
where l.source_utveckling_id::text=u.id::text and nullif(btrim(l.kategori),'') is null and nullif(btrim(u.kategori),'') is not null;
grant select(kategori),insert(kategori),update(kategori) on public.lanseringsplan to authenticated;
commit;
notify pgrst,'reload schema';
