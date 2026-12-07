-- Content Library step 1. Additive, repeatable; apply to TESTING ONLY.
-- No changes to rooms, published questions, existing IDs, revisions, or gameplay.
begin;
create table if not exists public.know_show_metadata_variables (
 id text primary key check (id ~ '^[a-z][a-z0-9-]{0,79}$'),
 label text not null check (char_length(btrim(label)) between 1 and 120),
 scope text not null check (scope in ('question','category')),
 kind text not null check (kind in ('choice','multi-choice','text','number','boolean','date')),
 filterable boolean not null default true,
 archived boolean not null default false,
 sort_order integer not null default 0 check (sort_order between 0 and 1000000),
 unique (id,scope)
);
create table if not exists public.know_show_metadata_options (
 variable_id text not null references public.know_show_metadata_variables(id) on delete restrict,
 id text not null check (id ~ '^[a-z][a-z0-9-]{0,79}$'),
 label text not null check (char_length(btrim(label)) between 1 and 120),
 archived boolean not null default false,
 sort_order integer not null default 0 check (sort_order between 0 and 1000000),
 primary key(variable_id,id)
);
-- Storage contract for future Question Lab / Category Lab assignment editor.
-- Subject IDs refer to the library's permanent IDs (bundled + live), not room IDs.
-- A missing row means unclassified. No assignments are seeded or writable by the app yet.
create table if not exists public.know_show_metadata_assignments (
 scope text not null check (scope in ('question','category')),
 subject_id text not null check (subject_id ~ '^[a-zA-Z0-9_.-]{1,160}$'),
 variable_id text not null,
 value jsonb not null check (jsonb_typeof(value) in ('string','array','number','boolean')),
 updated_at timestamptz not null default now(),
 primary key(scope,subject_id,variable_id),
 foreign key(variable_id,scope) references public.know_show_metadata_variables(id,scope) on delete restrict
);
create index if not exists ks_metadata_assignment_variable_idx on public.know_show_metadata_assignments(variable_id,scope);
-- No client policies. Step 2 will add tightly controlled writes; not direct browser access.
alter table public.know_show_metadata_variables enable row level security;
alter table public.know_show_metadata_options enable row level security;
alter table public.know_show_metadata_assignments enable row level security;
revoke all on public.know_show_metadata_variables,public.know_show_metadata_options,public.know_show_metadata_assignments from public,anon,authenticated,service_role;
grant select on public.know_show_metadata_variables,public.know_show_metadata_options,public.know_show_metadata_assignments to service_role;

-- Initial classifications only. Native category, difficulty, eligibility and question content stay in the existing library.
insert into public.know_show_metadata_variables(id,label,scope,kind,filterable,sort_order) values
 ('thinking-skill','Thinking Skill','question','choice',true,10),
 ('item-format','Item Format','question','choice',true,20),
 ('presentation-medium','Presentation Medium','question','multi-choice',true,30),
 ('response-method','Response Method','question','choice',true,40),
 ('scoring-method','Scoring Method','question','choice',false,50),
 ('verification-status','Verification Status','question','choice',true,60),
 ('category-type','Category Type','category','choice',true,70)
on conflict (id) do nothing;
insert into public.know_show_metadata_options(variable_id,id,label,sort_order) values
 ('thinking-skill','remember','Remember',10),('thinking-skill','recognize','Recognize',20),('thinking-skill','reason','Reason',30),('thinking-skill','connect','Connect',40),
 ('item-format','traditional','Traditional',10),('item-format','identification','Identification',20),('item-format','either-or','Either/Or',30),('item-format','true-false','True/False',40),('item-format','higher-lower','Higher or Lower',50),('item-format','missing-piece','Missing Piece',60),('item-format','estimation','Estimation',70),('item-format','sequencing','Sequencing',80),('item-format','ranking','Ranking',90),('item-format','matching','Matching',100),('item-format','multiple-answers','Multiple Answers',110),('item-format','odd-one-out','Odd One Out',120),('item-format','connections','Connections',130),('item-format','deduction','Deduction',140),('item-format','map-identification','Map Identification',150),('item-format','place-the-pin','Place the Pin',160),('item-format','progressive-clues','Progressive Clues',170),
 ('presentation-medium','text','Text',10),('presentation-medium','image','Image',20),('presentation-medium','map','Map',30),('presentation-medium','audio','Audio',40),('presentation-medium','video','Video',50),
 ('response-method','adaptable','Adaptable (written or choices)',10),('response-method','written','Written only',20),('response-method','binary-choice','Binary Choice',30),('response-method','multiple-select','Multiple Select',40),('response-method','ordering','Ordering',50),('response-method','matching','Matching',60),('response-method','numeric-entry','Numeric Entry',70),('response-method','map-pin','Map Pin',80),
 ('scoring-method','exact','Exact',10),('scoring-method','partial-credit','Partial Credit',20),('scoring-method','proximity','Proximity',30),
 ('verification-status','unverified','Unverified',10),('verification-status','needs-review','Needs Review',20),('verification-status','verified','Verified',30),
 ('category-type','knowledge-based','Knowledge-Based',10),('category-type','visual','Visual',20),('category-type','challenge-based','Challenge-Based',30)
on conflict (variable_id,id) do nothing;

-- A single consistent read for the developer API. Archived values are included to preserve meaning.
create or replace function public.ks_content_metadata_registry() returns jsonb
language sql stable security invoker set search_path = '' as $$
 select jsonb_build_object('schemaVersion',1,'variables',coalesce((
  select jsonb_agg(jsonb_build_object('id',v.id,'label',v.label,'scope',v.scope,'kind',v.kind,
   'filterable',v.filterable,'archived',v.archived,'sortOrder',v.sort_order,'options',coalesce((
    select jsonb_agg(jsonb_build_object('id',o.id,'label',o.label,'archived',o.archived,'sortOrder',o.sort_order) order by o.sort_order,o.id)
    from public.know_show_metadata_options o where o.variable_id=v.id
   ),'[]'::jsonb)) order by v.sort_order,v.id) from public.know_show_metadata_variables v
 ),'[]'::jsonb));
$$;
revoke all on function public.ks_content_metadata_registry() from public,anon,authenticated;
grant execute on function public.ks_content_metadata_registry() to service_role;
commit;

-- Verify fresh install: 7 variables, 43 options, 0 assignments. Re-running preserves edits and existing values.
select jsonb_build_object('schemaVersion',public.ks_content_metadata_registry()->'schemaVersion',
 'variables',(select count(*) from public.know_show_metadata_variables),
 'options',(select count(*) from public.know_show_metadata_options),
 'assignments',(select count(*) from public.know_show_metadata_assignments)) as content_metadata_check;
