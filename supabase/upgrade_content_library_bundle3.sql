-- Bundle 3: additive migration for TESTING ONLY. Run after Bundle 2.
begin;
alter table public.know_show_metadata_variables add column if not exists category_ids text[] not null default '{}'::text[];
create table if not exists public.know_show_category_blueprints (
 category_id text primary key references public.know_show_category_plans(id) on delete restrict,
 payload jsonb not null check(jsonb_typeof(payload)='object' and payload->>'categoryId'=category_id),
 updated_at timestamptz not null default now()
);
alter table public.know_show_category_blueprints enable row level security;
revoke all on public.know_show_category_blueprints from public,anon,authenticated,service_role;
grant select on public.know_show_category_blueprints to service_role;
create or replace function public.ks_content_metadata_registry() returns jsonb
language sql stable security invoker set search_path = '' as $$
 select jsonb_build_object('schemaVersion',1,'variables',coalesce((
  select jsonb_agg(jsonb_build_object('id',v.id,'label',v.label,'scope',v.scope,'kind',v.kind,
   'filterable',v.filterable,'archived',v.archived,'sortOrder',v.sort_order,'options',coalesce((
    select jsonb_agg(jsonb_build_object('id',o.id,'label',o.label,'archived',o.archived,'sortOrder',o.sort_order) order by o.sort_order,o.id)
    from public.know_show_metadata_options o where o.variable_id=v.id
   ),'[]'::jsonb)) || case when cardinality(v.category_ids)>0 then jsonb_build_object('categoryIds',to_jsonb(v.category_ids)) else '{}'::jsonb end order by v.sort_order,v.id) from public.know_show_metadata_variables v
 ),'[]'::jsonb));
$$;
create or replace function public.ks_metadata_management_save(p_expected jsonb,p_next jsonb) returns void language plpgsql security definer set search_path='' as $$
declare v jsonb; o jsonb; before_state jsonb; old_scope text; old_kind text;
begin
 perform pg_advisory_xact_lock(151501);
 before_state:=public.ks_content_metadata_registry();
 if before_state is distinct from p_expected then raise exception 'Registry changed; refresh and retry' using errcode='40001'; end if;
 if exists(select 1 from public.know_show_metadata_variables x where not exists(select 1 from jsonb_array_elements(p_next->'variables') n where n->>'id'=x.id)) then raise exception 'Archive variables instead of deleting them'; end if;
 if exists(select 1 from public.know_show_metadata_options x where not exists(select 1 from jsonb_array_elements(p_next->'variables') n cross join lateral jsonb_array_elements(n->'options') as opt(item) where n->>'id'=x.variable_id and opt.item->>'id'=x.id)) then raise exception 'Archive options instead of deleting them'; end if;
 for v in select value from jsonb_array_elements(p_next->'variables') loop
  select scope,kind into old_scope,old_kind from public.know_show_metadata_variables where id=v->>'id';
  if found and (old_scope<>v->>'scope' or old_kind<>v->>'kind') and (v->>'id'='category-type' or exists(select 1 from public.know_show_metadata_assignments where variable_id=v->>'id') or exists(select 1 from public.know_show_category_blueprints bp cross join lateral jsonb_array_elements(bp.payload->'targets') t where t->>'variableId'=v->>'id')) then raise exception 'Variable is in use' using errcode='40001'; end if;
  if exists(select 1 from jsonb_array_elements_text(coalesce(v->'categoryIds','[]'::jsonb)) c(id) where not exists(select 1 from public.know_show_category_plans p where p.id=c.id)) then raise exception 'Unknown category restriction';end if;
  insert into public.know_show_metadata_variables(id,label,scope,kind,filterable,archived,sort_order,category_ids) values(v->>'id',v->>'label',v->>'scope',v->>'kind',(v->>'filterable')::boolean,(v->>'archived')::boolean,(v->>'sortOrder')::integer,array(select jsonb_array_elements_text(coalesce(v->'categoryIds','[]'::jsonb)))) on conflict(id) do update set label=excluded.label,scope=excluded.scope,kind=excluded.kind,filterable=excluded.filterable,archived=excluded.archived,sort_order=excluded.sort_order,category_ids=excluded.category_ids;
  for o in select value from jsonb_array_elements(v->'options') loop
   insert into public.know_show_metadata_options(variable_id,id,label,archived,sort_order) values(v->>'id',o->>'id',o->>'label',(o->>'archived')::boolean,(o->>'sortOrder')::integer) on conflict(variable_id,id) do update set label=excluded.label,archived=excluded.archived,sort_order=excluded.sort_order;
  end loop;
 end loop;
 if before_state is distinct from public.ks_content_metadata_registry() then insert into public.know_show_content_editorial_history(subject,previous_payload,payload) values('metadata-registry',before_state,public.ks_content_metadata_registry());end if;
end;$$;
create or replace function public.ks_content_planning_export() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('schemaVersion',2,'blueprints',coalesce((select jsonb_agg(payload order by category_id) from public.know_show_category_blueprints),'[]'::jsonb),'registry',public.ks_content_metadata_registry(),'categories',coalesce((select jsonb_agg(jsonb_build_object('plan',payload,'revision',revision) order by id) from public.know_show_category_plans),'[]'::jsonb),'assignments',coalesce((select jsonb_agg(to_jsonb(a) order by scope,subject_id,variable_id) from public.know_show_metadata_assignments a),'[]'::jsonb));
$$;
create or replace function public.ks_apply_category_consolidation(p_watermark bigint,p_disabled text[],p_target text,p_plans jsonb,p_moves jsonb) returns void language plpgsql security definer set search_path='' as $$
declare x jsonb; current_plan public.know_show_category_plans%rowtype; revised jsonb; source_id text; actual_disabled text[]; current_watermark bigint;
begin
 perform pg_advisory_xact_lock(151501);
 perform pg_advisory_xact_lock(151500);
 select coalesce(max(revision),0) into current_watermark from public.know_show_question_revisions;
 select coalesce(array_agg(category_id order by category_id collate "C"),'{}'::text[]) into actual_disabled from public.know_show_category_availability where not enabled;
 if p_watermark<>current_watermark or actual_disabled is distinct from p_disabled then raise exception 'Library changed' using errcode='40001';end if;
 -- Lock draft writes until commit; never silently discard a saved draft.
 lock table public.know_show_question_drafts in share row exclusive mode;
 if exists(select 1 from public.know_show_question_drafts d join jsonb_array_elements(p_moves) m on d.question_id=m->>'id') then raise exception 'Saved drafts must be resolved first' using errcode='40001';end if;
 for x in select value from jsonb_array_elements(p_plans) loop
  select * into current_plan from public.know_show_category_plans where id=x->>'id';
  if not found or current_plan.revision<>(x->>'revision')::integer or current_plan.payload->>'status'='archived' then raise exception 'Refresh non-archived plans first' using errcode='40001';end if;
  if current_plan.id<>p_target and (current_plan.payload->>'mergeTarget'<>p_target or current_plan.payload->>'disposition'<>'merge-source') then raise exception 'Consolidation sources changed' using errcode='40001';end if;
 end loop;
 if exists(select 1 from public.know_show_category_plans c where c.payload->>'mergeTarget'=p_target and c.payload->>'disposition'='merge-source' and not exists(select 1 from jsonb_array_elements(p_plans) p where p->>'id'=c.id)) then raise exception 'Consolidation sources changed' using errcode='40001';end if;
 for x in select value from jsonb_array_elements(p_moves) loop
  if x->'payload'->>'categoryId'<>p_target or x->'payload'->>'id'<>x->>'id' or not exists(select 1 from jsonb_array_elements(p_plans) p where p->>'id'=x->'previous'->>'categoryId' and p->>'id'<>p_target) then raise exception 'Invalid move';end if;
  insert into public.know_show_question_revisions(question_id,kind,payload,previous_payload,reason) values(x->>'id',x->>'kind',x->'payload',x->'previous','Approved testing category consolidation into '||p_target);
 end loop;
 for x in select value from jsonb_array_elements(p_plans) loop
  source_id:=x->>'id'; if source_id=p_target then continue;end if;
  select * into current_plan from public.know_show_category_plans where id=source_id;
  revised:=current_plan.payload||jsonb_build_object('status','archived','disposition','merged');
  update public.know_show_category_plans set payload=revised,revision=revision+1,updated_at=now() where id=source_id;
  insert into public.know_show_content_editorial_history(subject,previous_payload,payload) values('category:'||source_id,current_plan.payload,revised);
  insert into public.know_show_category_availability(category_id,enabled,updated_at) values(source_id,false,now()) on conflict(category_id) do update set enabled=false,updated_at=now();
 end loop;
end;$$;

-- Snapshot token prevents stale editor / bulk writes. Serialize against registry,
-- category plan and question revision operations using the existing advisory locks.
create or replace function public.ks_blueprint_state() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('snapshot',s,'token',md5(s::text)) from (select public.ks_content_planning_export() s) x;
$$;
create or replace function public.ks_blueprint_write(p_expected text,p_watermark bigint,p_blueprint jsonb,p_changes jsonb) returns void language plpgsql security definer set search_path='' as $$
declare a jsonb; old_value jsonb; old_blueprint jsonb; v public.know_show_metadata_variables%rowtype;
begin
 perform pg_advisory_xact_lock(151501);
 perform pg_advisory_xact_lock(151500);
 if (public.ks_blueprint_state()->>'token') is distinct from p_expected or p_watermark<>(select coalesce(max(revision),0) from public.know_show_question_revisions) then raise exception 'Editorial library changed; reload' using errcode='40001';end if;
 if p_blueprint is not null then
  select payload into old_blueprint from public.know_show_category_blueprints where category_id=p_blueprint->>'categoryId';
  insert into public.know_show_category_blueprints(category_id,payload) values(p_blueprint->>'categoryId',p_blueprint) on conflict(category_id) do update set payload=excluded.payload,updated_at=now();
  insert into public.know_show_content_editorial_history(subject,previous_payload,payload) values('blueprint:'||(p_blueprint->>'categoryId'),old_blueprint,p_blueprint);
 end if;
 for a in select value from jsonb_array_elements(coalesce(p_changes,'[]'::jsonb)) loop
  select * into v from public.know_show_metadata_variables where id=a->>'variableId' and scope=a->>'scope';
  if not found or v.archived then raise exception 'Variable missing or archived';end if;
  select value into old_value from public.know_show_metadata_assignments where scope=a->>'scope' and subject_id=a->>'subjectId' and variable_id=a->>'variableId';
  if a->'value'='null'::jsonb then
   delete from public.know_show_metadata_assignments where scope=a->>'scope' and subject_id=a->>'subjectId' and variable_id=a->>'variableId';
  else
   insert into public.know_show_metadata_assignments(scope,subject_id,variable_id,value) values(a->>'scope',a->>'subjectId',a->>'variableId',a->'value') on conflict(scope,subject_id,variable_id) do update set value=excluded.value,updated_at=now();
  end if;
  if old_value is distinct from nullif(a->'value','null'::jsonb) then
   insert into public.know_show_content_editorial_history(subject,previous_payload,payload) values('characteristic:'||(a->>'scope')||':'||(a->>'subjectId')||':'||(a->>'variableId'),jsonb_build_object('value',old_value),jsonb_build_object('value',a->'value'));
  end if;
 end loop;
end;$$;
revoke all on function public.ks_blueprint_state(),public.ks_blueprint_write(text,bigint,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.ks_blueprint_state(),public.ks_blueprint_write(text,bigint,jsonb,jsonb) to service_role;
commit;
select jsonb_build_object('blueprints',(select count(*) from public.know_show_category_blueprints),'assignments',(select count(*) from public.know_show_metadata_assignments),'categoryPlans',(select count(*) from public.know_show_category_plans)) as bundle3_check;
