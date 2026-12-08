-- TESTING ONLY. Additive content import; never publishes questions or categories.
begin;
create table if not exists public.know_show_staged_content (
 id text primary key,
 payload jsonb not null check(jsonb_typeof(payload)='object' and payload->>'id'=id),
 updated_at timestamptz not null default now()
);
alter table public.know_show_staged_content enable row level security;
revoke all on public.know_show_staged_content from public,anon,authenticated,service_role;
grant select on public.know_show_staged_content to service_role;
create or replace function public.ks_content_import_state() returns jsonb language sql stable security definer set search_path='' as $$
 select x.s || jsonb_build_object('token',md5(x.s::text)) from (
 select public.ks_content_planning_export() || jsonb_build_object(
 'watermark',(select coalesce(max(revision),0) from public.know_show_question_revisions),
 'drafts',coalesce((select jsonb_agg(to_jsonb(d) order by question_id) from public.know_show_question_drafts d),'[]'::jsonb),
 'staged',coalesce((select jsonb_agg(payload order by id) from public.know_show_staged_content),'[]'::jsonb)) s
 ) x;
$$;
create or replace function public.ks_content_import_apply(p_expected text,p_watermark bigint,p_prepared jsonb) returns void language plpgsql security definer set search_path='' as $$
declare x jsonb; prior jsonb; old_registry jsonb; current_token text;
begin
 perform pg_advisory_xact_lock(151501);
 perform pg_advisory_xact_lock(151500);
 lock table public.know_show_question_drafts in share row exclusive mode;
 lock table public.know_show_staged_content in share row exclusive mode;
 if (public.ks_content_import_state()->>'token') is distinct from p_expected or p_watermark<>(select coalesce(max(revision),0) from public.know_show_question_revisions) then raise exception 'Import preview is stale' using errcode='40001'; end if;
 -- Existing RPCs retain all editorial history and enforce dependency checks.
 for x in select value from jsonb_array_elements(p_prepared->'categories') loop
  perform public.ks_category_plan_save(x->'plan'->>'id',(x->>'expectedRevision')::integer,x->'plan');
 end loop;
 old_registry:=public.ks_content_metadata_registry();
 if old_registry is distinct from p_prepared->'registry' then
  perform public.ks_metadata_management_save(old_registry,p_prepared->'registry');
 end if;
 for x in select value from jsonb_array_elements(p_prepared->'blueprints') loop
  current_token:=public.ks_blueprint_state()->>'token';
  perform public.ks_blueprint_write(current_token,p_watermark,x,'[]'::jsonb);
 end loop;
 if jsonb_array_length(p_prepared->'changes')>0 then
  current_token:=public.ks_blueprint_state()->>'token';
  perform public.ks_blueprint_write(current_token,p_watermark,null,p_prepared->'changes');
 end if;
 for x in select value from jsonb_array_elements(p_prepared->'drafts') loop
  -- Insert only: never overwrite a human editor's saved draft.
  insert into public.know_show_question_drafts(question_id,kind,payload,base_revision,reason)
  values(x->>'id',x->>'kind',x->'payload',(x->>'baseRevision')::bigint,x->>'reason');
  insert into public.know_show_content_editorial_history(subject,previous_payload,payload) values('import-draft:'||(x->>'id'),null,x);
 end loop;
 for x in select value from jsonb_array_elements(p_prepared->'staged') loop
  select payload into prior from public.know_show_staged_content where id=x->>'id';
  if prior is not null and coalesce((x->>'replaceStaged')::boolean,false) is not true then raise exception 'Staged draft already exists' using errcode='40001';end if;
  insert into public.know_show_staged_content(id,payload) values(x->>'id',x-'replaceStaged') on conflict(id) do update set payload=excluded.payload,updated_at=now();
  insert into public.know_show_content_editorial_history(subject,previous_payload,payload) values('staged:'||(x->>'id'),prior,x-'replaceStaged');
 end loop;
 for x in select value from jsonb_array_elements(p_prepared->'promote') loop
  delete from public.know_show_staged_content where id=x#>>'{}' returning payload into prior;
  if not found then raise exception 'Staged draft missing' using errcode='40001';end if;
  insert into public.know_show_content_editorial_history(subject,previous_payload,payload) values('staged:'||(x#>>'{}'),prior,jsonb_build_object('status','moved-to-question-lab'));
 end loop;
end;$$;
revoke all on function public.ks_content_import_state(),public.ks_content_import_apply(text,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.ks_content_import_state(),public.ks_content_import_apply(text,bigint,jsonb) to service_role;
commit;
select jsonb_build_object('stagingTable',to_regclass('public.know_show_staged_content') is not null,'importFunction',to_regprocedure('public.ks_content_import_apply(text,bigint,jsonb)') is not null,'stagedDrafts',(select count(*) from public.know_show_staged_content)) as bundle5_check;
