-- v408: run after installation. Review grouped stored values.
select 'Follow Up 1 / Collection Price' as vy,collection,product_drop,count(*) as antal
from public.utveckling group by collection,product_drop
union all
select 'Follow Up 2',collection,product_drop,count(*) from public.collection_follow_up_2 group by collection,product_drop
union all
select 'Lanseringsplan',collection,product_drop,count(*) from public.lanseringsplan group by collection,product_drop
order by vy,collection,product_drop;

-- Unknown names were kept unchanged; this result should normally be empty.
select 'utveckling' as tabell,id::text,collection from public.utveckling
where nullif(btrim(collection),'') is not null and collection !~ '^[0-9]{2} (Spring|Fall)$'
union all
select 'collection_follow_up_2',id::text,collection from public.collection_follow_up_2
where nullif(btrim(collection),'') is not null and collection !~ '^[0-9]{2} (Spring|Fall)$'
union all
select 'lanseringsplan',id::text,collection from public.lanseringsplan
where nullif(btrim(collection),'') is not null and collection !~ '^[0-9]{2} (Spring|Fall)$';
