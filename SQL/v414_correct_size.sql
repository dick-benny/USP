-- v414: correct the size in the list and any existing product values.
begin;
do $fix$
begin
 if exists(select 1 from public.planning_sizes where name='290x350') then
  update public.planning_sizes set is_active=false where name='290+x350';
 else
  update public.planning_sizes set name='290x350' where name='290+x350';
 end if;
end;
$fix$;
update public.utveckling set collection_price_size='290x350' where collection_price_size='290+x350';
update public.collection_follow_up_2 set collection_price_size='290x350' where collection_price_size='290+x350';
do $archive$
begin
 if to_regclass('public.planning_archive') is not null then
  update public.planning_archive set payload_json=jsonb_set(payload_json,'{collection_price_size}','"290x350"'::jsonb)
  where payload_json->>'collection_price_size'='290+x350';
 end if;
end;
$archive$;
commit;
select name,is_active from public.planning_sizes order by sort_order,name;
