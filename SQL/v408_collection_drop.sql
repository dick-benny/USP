-- v408: split legacy Collection strings into Collection and Drop.
-- Run the WHOLE file as database owner. All work is one transaction.
begin;
select pg_advisory_xact_lock(408001);
create table if not exists public.planning_collection_split_backup_v408(
 table_name text not null, row_id text not null, original_row jsonb not null,
 saved_at timestamptz not null default now(), primary key(table_name,row_id)
);
alter table public.planning_collection_split_backup_v408 enable row level security;
revoke all on public.planning_collection_split_backup_v408 from public,anon,authenticated;
create or replace function pg_temp.collection_parts(value text) returns text[]
language sql immutable as $parse$
 select regexp_match(btrim(value),'^(?:collection\s+)?([0-9]{4}|[0-9]{2})[\s–—-]+(spring|fall)(?:[\s–—-]+drop\s*([12]))?$','i');
$parse$;
create or replace function pg_temp.collection_name(value text) returns text
language sql immutable as $name$
 select case when p is null then value else right(p[1],2)||' '||initcap(lower(p[2])) end
 from (select pg_temp.collection_parts(value) p) s;
$name$;
create temporary table collection_split_names(name text primary key, active boolean, ordering integer) on commit drop;
insert into public.planning_collection_split_backup_v408(table_name,row_id,original_row)
select 'planning_collections',id::text,to_jsonb(c) from public.planning_collections c on conflict do nothing;
insert into collection_split_names
select pg_temp.collection_name(name),bool_or(is_active),min(sort_order)
from public.planning_collections where pg_temp.collection_parts(name) is not null group by 1;
create temporary table collection_split_report(table_name text, changed_rows integer, unknown_rows integer) on commit drop;
do $split$
declare t record; changed integer; unknown_count integer; conflict_count integer;
begin
 -- All public base tables with a real Collection text column and an ID.
 for t in select c.table_name from information_schema.columns c
 join information_schema.tables b on b.table_schema=c.table_schema and b.table_name=c.table_name
 where c.table_schema='public' and c.column_name='collection'
 and c.data_type in ('text','character varying') and b.table_type='BASE TABLE'
 and exists(select 1 from information_schema.columns i where i.table_schema='public' and i.table_name=c.table_name and i.column_name='id')
 order by c.table_name loop
  execute format('lock table public.%I in share row exclusive mode',t.table_name);
  execute format('alter table public.%I add column if not exists product_drop text',t.table_name);
  execute format('insert into public.planning_collection_split_backup_v408(table_name,row_id,original_row) select %L,id::text,to_jsonb(r) from public.%I r where nullif(btrim(collection),'''') is not null on conflict do nothing',t.table_name,t.table_name);
  execute format('select count(*) from public.%I where (pg_temp.collection_parts(collection))[3] is not null and nullif(product_drop,'''') is not null and product_drop <> ''Drop ''||(pg_temp.collection_parts(collection))[3]',t.table_name) into conflict_count;
  if conflict_count>0 then raise exception 'Motstridiga Drop-värden i %. Ingen ändring sparad.',t.table_name; end if;
  -- Only known obsolete fixed Collection checks; all other constraints remain.
  execute format('alter table public.%I drop constraint if exists %I',t.table_name,t.table_name||'_collection_check');
  if t.table_name='collection_follow_up_2' then
   alter table public.collection_follow_up_2 drop constraint if exists utveckling_collection_check;
  end if;
  execute format('insert into collection_split_names(name,active,ordering) select distinct pg_temp.collection_name(collection),true,1000 from public.%I where pg_temp.collection_parts(collection) is not null on conflict(name) do update set active=true',t.table_name);
  execute format('update public.%I set product_drop=coalesce(nullif(product_drop,''''),''Drop ''||(pg_temp.collection_parts(collection))[3]),collection=pg_temp.collection_name(collection) where pg_temp.collection_parts(collection) is not null and (collection is distinct from pg_temp.collection_name(collection) or (nullif(product_drop,'''') is null and (pg_temp.collection_parts(collection))[3] is not null))',t.table_name);
  get diagnostics changed=row_count;
  execute format('select count(*) from public.%I where nullif(btrim(collection),'''') is not null and pg_temp.collection_parts(collection) is null',t.table_name) into unknown_count;
  insert into collection_split_report values(t.table_name,changed,unknown_count);
  -- Keep original table-level access/RLS; add only access to the new field.
  execute format('grant select(product_drop),insert(product_drop),update(product_drop) on public.%I to authenticated',t.table_name);
 end loop;
end;
$split$;

-- Archived product snapshots must restore with the same split fields.
do $archive$
begin
 if to_regclass('public.planning_archive') is not null then
  insert into public.planning_collection_split_backup_v408(table_name,row_id,original_row)
  select 'planning_archive',id::text,to_jsonb(a) from public.planning_archive a
  where pg_temp.collection_parts(payload_json->>'collection') is not null on conflict do nothing;
  if exists(select 1 from public.planning_archive where (pg_temp.collection_parts(payload_json->>'collection'))[3] is not null and nullif(payload_json->>'product_drop','') is not null and payload_json->>'product_drop'<>'Drop '||(pg_temp.collection_parts(payload_json->>'collection'))[3]) then
   raise exception 'Motstridiga Drop-värden i arkivet. Ingen ändring sparad.';
  end if;
  insert into collection_split_names(name,active,ordering)
  select distinct pg_temp.collection_name(payload_json->>'collection'),true,1000 from public.planning_archive
  where pg_temp.collection_parts(payload_json->>'collection') is not null on conflict(name) do update set active=true;
  update public.planning_archive set payload_json=payload_json||jsonb_build_object(
   'collection',pg_temp.collection_name(payload_json->>'collection'),
   'product_drop',coalesce(nullif(payload_json->>'product_drop',''),'Drop '||(pg_temp.collection_parts(payload_json->>'collection'))[3]))
  where pg_temp.collection_parts(payload_json->>'collection') is not null and (
   payload_json->>'collection' is distinct from pg_temp.collection_name(payload_json->>'collection') or
   (nullif(payload_json->>'product_drop','') is null and (pg_temp.collection_parts(payload_json->>'collection'))[3] is not null));
 end if;
end;
$archive$;

-- Keep old list rows as inactive history; active options contain Collection only.
update public.planning_collections set is_active=false
where pg_temp.collection_parts(name) is not null and name<>pg_temp.collection_name(name);
insert into public.planning_collections(name,is_active,sort_order)
select name,active,ordering from collection_split_names on conflict do nothing;
update public.planning_collections c set name=n.name,is_active=(c.is_active or n.active)
from collection_split_names n where lower(c.name)=lower(n.name);
-- Old names with a different spelling must remain inactive.
update public.planning_collections set is_active=false
where pg_temp.collection_parts(name) is not null and name<>pg_temp.collection_name(name);
select * from collection_split_report order by table_name;
commit;
