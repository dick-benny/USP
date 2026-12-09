-- Run before uploading v440. Converts old markup exactly once per table.
begin;
do $migration$
declare target text;
begin
 foreach target in array array['utveckling','collection_follow_up_2'] loop
  execute format('lock table public.%I in access exclusive mode', target);
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name=target and column_name='collection_price_landed') then
   execute format('alter table public.%I add column if not exists collection_price_landed numeric default 0',target);
   execute format('update public.%I set collection_price_markup=collection_price_markup-200 where collection_price_markup is not null',target);
  end if;
  execute format('grant select (collection_price_landed), insert (collection_price_landed), update (collection_price_landed) on public.%I to authenticated',target);
 end loop;
end;
$migration$;
commit;
notify pgrst,'reload schema';
