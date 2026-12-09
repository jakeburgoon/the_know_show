-- Testing first. Requires Bundles 1–5 and Format Family (Sports Pilot 2).
begin;
select pg_advisory_xact_lock(151501);
select pg_advisory_xact_lock(151500);
do $$ begin
 if not exists(select 1 from public.know_show_metadata_variables where id='format-family' and scope='question' and kind='choice' and not archived) then raise exception 'Import Format Family from Sports Pilot 2 first'; end if;
end $$;
create or replace function public.ks_sync_format_family() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare sid text; fmt text;
begin
 if tg_op='DELETE' then
  if old.scope<>'question' or old.variable_id<>'item-format' then return old; end if;
  sid=old.subject_id;
 else
  if new.scope<>'question' or new.variable_id<>'item-format' then return new; end if;
  sid=new.subject_id;fmt=new.value#>>'{}';
 end if;
 if fmt in ('traditional','either-or','sequencing','connections','missing-piece','estimation','matching','multiple-answers','odd-one-out','place-the-pin') then
  insert into public.know_show_metadata_assignments(scope,subject_id,variable_id,value) values('question',sid,'format-family',to_jsonb(case when fmt='traditional' then 'direct' else 'alternate' end))
  on conflict(scope,subject_id,variable_id) do update set value=excluded.value,updated_at=now() where know_show_metadata_assignments.value is distinct from excluded.value;
 else
  delete from public.know_show_metadata_assignments where scope='question' and subject_id=sid and variable_id='format-family';
 end if;
 if tg_op='DELETE' then return old; end if;return new;
end $$;
-- Direct family assignments from old imports are normalized to the canonical Item Format.
create or replace function public.ks_normalize_format_family() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare fmt text;
begin
 if new.scope='question' and new.variable_id='format-family' then
  select value#>>'{}' into fmt from public.know_show_metadata_assignments where scope='question' and subject_id=new.subject_id and variable_id='item-format';
  if fmt in ('traditional','either-or','sequencing','connections','missing-piece','estimation','matching','multiple-answers','odd-one-out','place-the-pin') then new.value=to_jsonb(case when fmt='traditional' then 'direct' else 'alternate' end); else return null; end if;
 end if;return new;
end $$;
drop trigger if exists ks_sync_format_family on public.know_show_metadata_assignments;
create trigger ks_sync_format_family after insert or update or delete on public.know_show_metadata_assignments for each row execute function public.ks_sync_format_family();
drop trigger if exists ks_normalize_format_family on public.know_show_metadata_assignments;
create trigger ks_normalize_format_family before insert or update on public.know_show_metadata_assignments for each row execute function public.ks_normalize_format_family();
create table if not exists public.know_show_pending_question_verification (
 question_id text primary key references public.know_show_question_drafts(question_id) on delete cascade,
 base_revision bigint not null, payload jsonb not null
);
alter table public.know_show_pending_question_verification enable row level security;
revoke all on public.know_show_pending_question_verification from public,anon,authenticated,service_role;
create or replace function public.ks_reconcile_published_question() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare fmt text; oldp jsonb:=new.previous_payload; newp jsonb:=new.payload;
begin
 fmt=case newp#>>'{interaction,kind}' when 'binary' then 'either-or' when 'ordering' then 'sequencing' when 'matching' then 'matching' when 'estimation' then 'estimation' when 'multiple-select' then 'multiple-answers' else null end;
 if fmt is not null then
  insert into public.know_show_metadata_assignments(scope,subject_id,variable_id,value) values('question',new.question_id,'item-format',to_jsonb(fmt)) on conflict(scope,subject_id,variable_id) do update set value=excluded.value,updated_at=now();
 elsif oldp#>>'{interaction,kind}' is not null then
  insert into public.know_show_metadata_assignments(scope,subject_id,variable_id,value) values('question',new.question_id,'item-format','"traditional"') on conflict(scope,subject_id,variable_id) do update set value=excluded.value,updated_at=now();
 end if;
 -- Do not invalidate a new, preverified question. Revisions of content-bearing fields need another review.
 if oldp is not null and exists(select 1 from unnest(array['prompt','answer','aliases','distractors','interaction','sourceUrl','hint','hints','puzzle','image','topicPreview']) as fields(key) where oldp->key is distinct from newp->key) then
  update public.know_show_metadata_assignments set value='"needs-review"',updated_at=now() where scope='question' and subject_id=new.question_id and variable_id='verification-status' and value='"verified"';
 end if;
 -- A researched imported draft is certified only if the exact content is published.
 if exists(select 1 from public.know_show_pending_question_verification v where v.question_id=new.question_id and v.base_revision=coalesce((oldp->>'libraryRevision')::bigint,0) and (v.payload-'sourceStatus'-'libraryRevision')=(newp-'sourceStatus'-'libraryRevision')) then
  insert into public.know_show_metadata_assignments(scope,subject_id,variable_id,value) values('question',new.question_id,'verification-status','"verified"') on conflict(scope,subject_id,variable_id) do update set value=excluded.value,updated_at=now();
 end if;
 return new;
end $$;
drop trigger if exists ks_reconcile_published_question on public.know_show_question_revisions;
create trigger ks_reconcile_published_question after insert on public.know_show_question_revisions for each row execute function public.ks_reconcile_published_question();
-- Backfill actual structured formats from the latest published revision, even if incorrectly classified.
with latest as (select distinct on(question_id) question_id,payload from public.know_show_question_revisions order by question_id,revision desc), formats as (select question_id,case payload#>>'{interaction,kind}' when 'binary' then 'either-or' when 'ordering' then 'sequencing' when 'matching' then 'matching' when 'estimation' then 'estimation' when 'multiple-select' then 'multiple-answers' end fmt from latest)
insert into public.know_show_metadata_assignments(scope,subject_id,variable_id,value) select 'question',question_id,'item-format',to_jsonb(fmt) from formats where fmt is not null on conflict(scope,subject_id,variable_id) do update set value=excluded.value,updated_at=now();
-- Reconcile missing and incorrect family values, including already classified items.
update public.know_show_metadata_assignments set value=value where scope='question' and variable_id='item-format';
delete from public.know_show_metadata_assignments f where f.scope='question' and f.variable_id='format-family' and not exists(select 1 from public.know_show_metadata_assignments i where i.scope='question' and i.subject_id=f.subject_id and i.variable_id='item-format' and i.value#>>'{}' in ('traditional','either-or','sequencing','connections','missing-piece','estimation','matching','multiple-answers','odd-one-out','place-the-pin'));
revoke all on function public.ks_sync_format_family(),public.ks_normalize_format_family(),public.ks_reconcile_published_question() from public,anon,authenticated;

-- Return the exact saved-draft timestamps in the same transaction as the import.
-- The client publishes only the receipts it just imported, never unrelated saved drafts.
create or replace function public.ks_content_import_apply_receipt(p_expected text,p_watermark bigint,p_prepared jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare receipt jsonb;
begin
 perform public.ks_content_import_apply(p_expected,p_watermark,p_prepared);
 insert into public.know_show_pending_question_verification(question_id,base_revision,payload)
 select d.question_id,d.base_revision,d.payload from public.know_show_question_drafts d join jsonb_array_elements_text(coalesce(p_prepared->'verifyOnPublish','[]'::jsonb)) v(id) on d.question_id=v.id
 where d.payload->>'sourceUrl' ~* '^https?://[^[:space:]]+$';
 select coalesce(jsonb_agg(jsonb_build_object('id',d.question_id,'updatedAt',d.updated_at,'enabled',d.payload->'enabled','baseRevision',d.base_revision,'kind',d.kind) order by d.question_id),'[]'::jsonb) into receipt
 from public.know_show_question_drafts d join jsonb_array_elements(p_prepared->'drafts') x on d.question_id=x->>'id';
 return receipt;
end $$;
revoke all on function public.ks_content_import_apply_receipt(text,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.ks_content_import_apply_receipt(text,bigint,jsonb) to service_role;
create or replace function public.ks_game_eligibility_snapshot() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('exported',public.ks_library_export(),'assignments',coalesce((select jsonb_agg(to_jsonb(a)) from public.know_show_metadata_assignments a where scope='question' and variable_id in ('verification-status','presentation-medium','item-format')),'[]'::jsonb));
$$;
revoke all on function public.ks_game_eligibility_snapshot() from public,anon,authenticated;
grant execute on function public.ks_game_eligibility_snapshot() to service_role;
commit;
select variable_id,value,count(*) from public.know_show_metadata_assignments where variable_id in ('format-family','verification-status') group by variable_id,value order by variable_id,value;
