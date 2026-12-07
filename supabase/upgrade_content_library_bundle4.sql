-- Bundle 4 TESTING ONLY. Back up/export editorial planning data before running.
-- Keep canonical IDs stable, archive seven redundant options, migrate references atomically.
begin;
select pg_advisory_xact_lock(151501);
select pg_advisory_xact_lock(151500);
create temporary table ks_format_map(old_id text primary key,new_id text not null) on commit drop;
insert into ks_format_map values ('identification','traditional'),('map-identification','traditional'),('true-false','either-or'),('higher-lower','either-or'),('ranking','sequencing'),('deduction','connections'),('progressive-clues','connections');
do $$
declare before_registry jsonb; a record; b record; next_payload jsonb; next_value jsonb;
begin
 if not exists(select 1 from public.know_show_metadata_variables where id='item-format' and scope='question' and kind='choice' and not archived) then raise exception 'Expected active single-choice Item Format; review custom changes first'; end if;
 if exists(select 1 from (values ('traditional'),('either-or'),('sequencing'),('connections'),('missing-piece'),('estimation'),('matching'),('multiple-answers'),('odd-one-out'),('place-the-pin'),('identification'),('map-identification'),('true-false'),('higher-lower'),('ranking'),('deduction'),('progressive-clues')) v(id) where not exists(select 1 from public.know_show_metadata_options o where o.variable_id='item-format' and o.id=v.id)) then raise exception 'Expected original Item Format options; review registry first';end if;
 if exists(select 1 from public.know_show_metadata_assignments where variable_id='item-format' and jsonb_typeof(value)<>'string') then raise exception 'Unexpected non-string Item Format assignment; review first';end if;
 before_registry:=public.ks_content_metadata_registry();
 -- Preserve each previous assignment in the existing editorial audit trail.
 for a in select x.*,m.new_id from public.know_show_metadata_assignments x join pg_temp.ks_format_map m on x.value=to_jsonb(m.old_id) where x.variable_id='item-format' loop
  next_value:=to_jsonb(a.new_id);
  update public.know_show_metadata_assignments set value=next_value,updated_at=now() where scope=a.scope and subject_id=a.subject_id and variable_id=a.variable_id;
  insert into public.know_show_content_editorial_history(subject,previous_payload,payload) values('characteristic:'||a.scope||':'||a.subject_id||':item-format',jsonb_build_object('value',a.value),jsonb_build_object('value',next_value));
 end loop;
 -- Sum overlapping targets for the same category and difficulty; leave all other targets unchanged.
 for b in select * from public.know_show_category_blueprints bp where exists(select 1 from jsonb_array_elements(bp.payload->'targets') t join pg_temp.ks_format_map m on t->>'value'=m.old_id where t->>'variableId'='item-format') loop
  with targets as (select t,ord,coalesce(m.new_id,t->>'value') as val from jsonb_array_elements(b.payload->'targets') with ordinality as x(t,ord) left join pg_temp.ks_format_map m on t->>'variableId'='item-format' and t->>'value'=m.old_id),
  grouped as (select jsonb_build_object('variableId','item-format','value',val,'level',(t->>'level')::integer,'count',sum((t->>'count')::integer)) as item,min(ord) as ord from targets where t->>'variableId'='item-format' group by val,t->>'level'
  union all select t,ord from targets where t->>'variableId'<>'item-format')
  select jsonb_set(b.payload,'{targets}',coalesce(jsonb_agg(item order by ord),'[]'::jsonb)) into next_payload from grouped;
  if exists(select 1 from jsonb_array_elements(next_payload->'targets') t where (t->>'count')::numeric>10000) then raise exception 'Combined target exceeds maximum in category %; review before migration',b.category_id;end if;
  update public.know_show_category_blueprints set payload=next_payload,updated_at=now() where category_id=b.category_id;
  insert into public.know_show_content_editorial_history(subject,previous_payload,payload) values('blueprint:'||b.category_id,b.payload,next_payload);
 end loop;
 update public.know_show_metadata_options o set archived=true where variable_id='item-format' and id in (select old_id from pg_temp.ks_format_map) and not archived;
 update public.know_show_metadata_options o set label=v.label,sort_order=v.ord,archived=false from (values ('traditional','Direct Question',10),('either-or','Two Choices',20),('sequencing','Put It in Order',30),('connections','Clues & Connections',40),('missing-piece','Missing Piece',50),('estimation','Estimation',60),('matching','Matching',70),('multiple-answers','Multiple Answers',80),('odd-one-out','Odd One Out',90),('place-the-pin','Place the Pin',100)) v(id,label,ord) where o.variable_id='item-format' and o.id=v.id and (o.label,o.sort_order,o.archived) is distinct from (v.label,v.ord,false);
 if before_registry is distinct from public.ks_content_metadata_registry() then insert into public.know_show_content_editorial_history(subject,previous_payload,payload) values('metadata-registry',before_registry,public.ks_content_metadata_registry());end if;
end $$;
commit;
select jsonb_build_object('activeFormats',(select count(*) from public.know_show_metadata_options where variable_id='item-format' and not archived),'archivedFormats',(select count(*) from public.know_show_metadata_options where variable_id='item-format' and archived),'blueprints',(select count(*) from public.know_show_category_blueprints),'assignments',(select count(*) from public.know_show_metadata_assignments)) as bundle4_check;
-- Both counts should be zero after the migration.
select jsonb_build_object('legacyAssignments',(select count(*) from public.know_show_metadata_assignments where variable_id='item-format' and (value #>> '{}') in ('identification','map-identification','true-false','higher-lower','ranking','deduction','progressive-clues')),'legacyTargets',(select count(*) from public.know_show_category_blueprints b cross join lateral jsonb_array_elements(b.payload->'targets') t where t->>'variableId'='item-format' and t->>'value' in ('identification','map-identification','true-false','higher-lower','ranking','deduction','progressive-clues'))) as format_reference_check;
