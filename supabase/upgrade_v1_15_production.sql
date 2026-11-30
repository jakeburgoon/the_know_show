-- THE KNOW SHOW v1.15.0 — PRODUCTION MIGRATION
-- Run only in the original production Supabase project, AFTER Preview RC verification
-- and a production backup. Existing rooms, exposure history and feedback are retained.
-- Do not copy the testing database or its revision watermark.
begin;
do $$
begin
 if to_regclass('public.know_show_rooms') is null or to_regclass('public.know_show_members') is null
 or to_regclass('public.know_show_feedback') is null or to_regclass('public.know_show_category_availability') is null
 or to_regclass('public.know_show_question_exposures') is null
 or to_regprocedure('public.ks_commit_room_exposure(text,bigint,jsonb,jsonb)') is null
 or to_regprocedure('public.ks_read_group_exposure_history(text[])') is null then
  raise exception 'Missing existing v1.14 production prerequisites. Stop and verify the project and prior migrations.';
 end if;
end;
$$;
-- v1.15 library foundation. Additive; no existing records are modified.
-- DO NOT expose service-role credentials or these tables to browser clients.
create table if not exists public.know_show_question_revisions (
 revision bigint generated always as identity primary key,
 question_id text not null,
 kind text not null check(kind in ('regular','final')),
 payload jsonb not null check(jsonb_typeof(payload)='object'),
 previous_payload jsonb,
 reason text not null check(length(reason) between 1 and 1000),
 created_at timestamptz not null default now(),
 check(payload->>'id'=question_id)
);
create index if not exists ks_question_revisions_id on public.know_show_question_revisions(question_id,revision desc);
create table if not exists public.know_show_question_drafts (
 question_id text primary key,
 kind text not null check(kind in ('regular','final')),
 payload jsonb not null check(jsonb_typeof(payload)='object'),
 base_revision bigint not null default 0,
 reason text not null default '',
 updated_at timestamptz not null default now(),
 check(payload->>'id'=question_id)
);
-- Immutable catalog snapshots shared by shows using the same effective library.
create table if not exists public.know_show_library_snapshots (
 id text primary key check(id ~ '^[0-9a-f]{64}$'),
 payload jsonb not null check(jsonb_typeof(payload)='object'),
 created_at timestamptz not null default now()
);
alter table public.know_show_question_revisions enable row level security;
alter table public.know_show_question_drafts enable row level security;
alter table public.know_show_library_snapshots enable row level security;
revoke all on public.know_show_question_revisions,public.know_show_question_drafts,public.know_show_library_snapshots from public,anon,authenticated;
grant select on public.know_show_question_revisions to service_role;
grant select,insert,update,delete on public.know_show_question_drafts to service_role;
grant select,insert on public.know_show_library_snapshots to service_role;
-- One consistent export; no PostgREST 1,000-row pagination truncation.
create or replace function public.ks_library_export() returns jsonb language sql stable security definer set search_path=public,pg_temp as $$
 select jsonb_build_object('schemaVersion',1,'watermark',coalesce(max(revision),0),'revisions',coalesce(jsonb_agg(to_jsonb(r) order by revision),'[]'::jsonb)) from public.know_show_question_revisions r;
$$;
-- Publication is globally serialized. The server validates the proposed bank before calling this RPC.
-- Reject concurrent changes in the bank or category availability; never silently overwrite newer edits.
create or replace function public.ks_publish_question(p_watermark bigint,p_disabled text[],p_id text,p_kind text,p_payload jsonb,p_previous jsonb,p_reason text,p_resolve boolean) returns bigint language plpgsql security definer set search_path=public,pg_temp as $$
 declare current_watermark bigint; disabled text[]; new_revision bigint;
 begin
 perform pg_advisory_xact_lock(151500);
 select coalesce(max(revision),0) into current_watermark from public.know_show_question_revisions;
 select coalesce(array_agg(category_id order by category_id COLLATE "C"),'{}'::text[]) into disabled from public.know_show_category_availability where not enabled;
 if p_watermark<>current_watermark or disabled is distinct from p_disabled then raise exception 'Library changed; refresh and retry' using errcode='40001'; end if;
 insert into public.know_show_question_revisions(question_id,kind,payload,previous_payload,reason) values(p_id,p_kind,p_payload,p_previous,p_reason) returning revision into new_revision;
 delete from public.know_show_question_drafts where question_id=p_id;
 if p_resolve then update public.know_show_feedback set status='resolved' where kind='question' and question_id=p_id and status in ('new','under-review'); end if;
 return new_revision;
 end;
$$;
create or replace function public.ks_set_library_category(p_watermark bigint,p_disabled text[],p_id text,p_enabled boolean) returns void language plpgsql security definer set search_path=public,pg_temp as $$
 declare current_watermark bigint; disabled text[];
 begin
 perform pg_advisory_xact_lock(151500);
 select coalesce(max(revision),0) into current_watermark from public.know_show_question_revisions;
 select coalesce(array_agg(category_id order by category_id COLLATE "C"),'{}'::text[]) into disabled from public.know_show_category_availability where not enabled;
 if p_watermark<>current_watermark or disabled is distinct from p_disabled then raise exception 'Library changed; refresh and retry' using errcode='40001'; end if;
 insert into public.know_show_category_availability(category_id,enabled,updated_at) values(p_id,p_enabled,now()) on conflict(category_id) do update set enabled=excluded.enabled,updated_at=excluded.updated_at;
 end;
$$;
revoke all on function public.ks_library_export(),public.ks_publish_question(bigint,text[],text,text,jsonb,jsonb,text,boolean),public.ks_set_library_category(bigint,text[],text,boolean) from public,anon,authenticated;
grant execute on function public.ks_library_export(),public.ks_publish_question(bigint,text[],text,text,jsonb,jsonb,text,boolean),public.ks_set_library_category(bigint,text[],text,boolean) to service_role;

-- Private image bucket; no public bucket or client upload policies.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('know-show-trivia-images','know-show-trivia-images',false,900000,array['image/webp'])
on conflict (id) do update set public=false,file_size_limit=900000,allowed_mime_types=array['image/webp'];

commit;
-- Verification only; expected for a first production install: 0 revisions, watermark 0, private bucket ready.
select jsonb_build_object(
 'schemaVersion', public.ks_library_export()->'schemaVersion',
 'watermark', public.ks_library_export()->'watermark',
 'revisionCount',jsonb_array_length(public.ks_library_export()->'revisions'),
 'privateImageBucketReady',exists(select 1 from storage.buckets where id='know-show-trivia-images' and public=false and file_size_limit=900000),
 'roomsRetained',(select count(*) from public.know_show_rooms),
 'feedbackRetained',(select count(*) from public.know_show_feedback)
) as v115_production_check;
