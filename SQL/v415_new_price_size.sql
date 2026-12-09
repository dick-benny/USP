-- v415: duplicate a Collection Price product with empty size/RRP.
begin;
create or replace function public.planning_copy_price_size(p_id text)
returns text language plpgsql security invoker set search_path='' as $copy$
declare payload jsonb; columns_sql text; new_id text;
begin
 if not public.planning_lists_access(false) then raise exception 'Behörighet saknas.'; end if;
 select to_jsonb(r) into payload from public.utveckling r where id::text=p_id for share;
 if payload is null then raise exception 'Produkten kunde inte hittas.'; end if;
 if not coalesce((payload->>'visa_pre_lansering')::boolean,false) then raise exception 'Produkten finns inte i Collection Price.'; end if;
 payload=payload||jsonb_build_object('collection_price_size',null,'collection_price_text',null,'visa_pre_lansering',true,'follow_up_completed',true);
 select string_agg(quote_ident(attname),',' order by attnum) into columns_sql
 from pg_catalog.pg_attribute
 where attrelid='public.utveckling'::regclass and attnum>0 and not attisdropped
 and attgenerated='' and attidentity='' and attname not in ('id','created_at','updated_at');
 execute format('insert into public.utveckling (%s) select %s from jsonb_populate_record(null::public.utveckling,$1) returning id::text',columns_sql,columns_sql) into new_id using payload;
 return new_id;
end;
$copy$;
revoke all on function public.planning_copy_price_size(text) from public,anon;
grant execute on function public.planning_copy_price_size(text) to authenticated;
commit;
select to_regprocedure('public.planning_copy_price_size(text)') is not null as funktion_skapad;
