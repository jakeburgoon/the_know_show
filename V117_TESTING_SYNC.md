# v1.17.0 — synchronized testing branch (Stage 3 Refinement 4)

## Baselines and scope
- Current production source: `main` at `44d5352c6c73839053022c819be890506ebad718` (user-supplied GitHub archive).
- Current testing source: `v1.15.0-testing` at `e6276eecdb571c27dadf591e7efe06cbdc918af3` (user-supplied GitHub archive).
- Start with the current main snapshot, which already contains the consolidated v1.17.0 soundtrack, Final Word timing, and review navigation updates. Overlay the approved Stage 3 Refinement 4 package. The testing snapshot contains no file absent from main; common-file differences were reviewed and the current main versions are the selected baseline. Snapshot comparison cannot establish the complete commit history or prove that every historical testing-only edit was carried forward. Both uploaded snapshots are the backups.
- Retain all current production bundled question content: 79 categories, 1,047 regular questions, 161 category-linked Final Word records (82 older records retained for history and 79 rebuilt records, not all eligible). No planned category consolidation, blueprint changes or new scoring changes are included.
- Keep production `src/lib/library-sync.json` at watermark 1 and preserve its bundled revision metadata. Preview treats the same content as a fresh baseline with independent revision numbering, using `VERCEL_ENV=preview` at build and runtime. It strips only inherited revision numbers from an in-memory copy, overlays its own published test revisions, and does not edit the production ledger. The build check accepts Preview's own export sequence, while production still requires exact synchronization. Do not run the bank-writing sync command against Preview; export and selectively promote approved content instead.
- Test-only published edits remain in test Supabase and continue to overlay the new bundled bank. They are not silently imported into the production bank. The actual database contents, current environment settings and exact test revision payloads are not in the supplied ZIPs. Some older test edits may conflict with more recent production content; check below before playing.

## Before uploading
1. Finish any active test shows. Keep both original ZIPs. Export published test question revisions in the Developer Portal (or save the read-only SQL result below from the **testing** Supabase project). Back up test data if it matters to you. Do not delete or reset revision history, room data, drafts, flags or exposure data.
2. In Vercel, confirm the existing Preview branch `v1.15.0-testing` has the testing project's `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `DEVELOPER_PASSWORD`. Check the project URL against the separate testing Supabase project's dashboard, and confirm system environment variable `VERCEL_ENV=preview` is exposed. Do not share keys or passwords. Do not change Production settings.
3. The supplied branch SQL files are byte-identical between main and testing. No new migration is needed **if** the testing project's v1.15 library/image and earlier migrations were applied successfully. If in doubt, use these read-only checks in the testing project's SQL editor:

```sql
select jsonb_build_object(
 'schemaVersion', public.ks_library_export()->'schemaVersion',
 'watermark', public.ks_library_export()->'watermark',
 'revisionCount', jsonb_array_length(public.ks_library_export()->'revisions'),
 'privateImageBucketReady', exists(select 1 from storage.buckets where id='know-show-trivia-images' and public=false)
) as testing_library_check;
select public.ks_library_export() as test_revision_backup;
```

Check schemaVersion=1 and privateImageBucketReady=true. Any nonnegative testing watermark is fine. If a function/table is missing or the query fails, stop and inspect the testing schema; do not run a destructive reset or blindly apply production initialization.

Optional overlap review (read-only): these eight regular questions differ between the two bundled banks, and may have old Preview revisions. Inspect the latest rows if returned; the normal Preview overlay intentionally gives test edits priority. Compare to the current main bank before promoting any change. Older test edits with invalid content may need review before a live library can load.

```sql
select distinct on (question_id) question_id, revision, reason, payload
from public.know_show_question_revisions
where question_id in ('classic-poster-01','v192-christmas-sing-along-3-3',
 'legacy-movies-0','legacy-rhyme-1','earth-l3-1','season-christmas-music-1-6',
 'space-l2-2','v170-sci-fi-2-4')
order by question_id, revision desc;
```

## Install
- Extract the changed-files ZIP into the root of a local checkout of the **existing testing branch**, replacing matching files. Keep all other tracked files. It contains the complete delta from the supplied testing snapshot to the synchronized target. Do not upload the ZIP itself or apply it to main. No intermediate packages needed.
- Prefer one commit via GitHub Desktop or Git: verify the selected branch is `v1.15.0-testing`, copy the extracted contents over the checkout (preserve folder structure), review the changes, commit and push. If using GitHub's browser uploader, upload in batches to matching folders (limit 100 files per upload); put media and documentation first, then code/banks/tests together where possible. Do not play intermediate Preview builds. The final deployment must include every changed file.
- Open the final Vercel Preview deployment. Check the build log, confirm the test database is connected, and verify Question Lab and a new room load. Finish the Stage 3 checklist in V117_STAGE3_REFINEMENT_4.md. Use the correct Preview URL on all devices; never promote a Preview deployment to production.
- Rename the branch only after the successful synchronized build. Reassign branch-specific Preview variables and any preview aliases/domains to `testing` and verify isolation before using the renamed branch. A GitHub branch name does not determine the actual app version; package.json is already 1.17.0.

## Validation and limits
198 engine tests, 110 UI source-contract tests, 7 simulated audio tests, strict game TypeScript validation pass. Mocked live-sync checks pass for Preview at watermark 0 and 13, Production at exact watermark 1, and rejection of Production watermark 0 or 2. Actual full Next.js/Vercel build and real-device/DB tests remain pending; full dependencies are not installed in this environment. No GitHub, Vercel or Supabase settings or data have been changed by preparing this package. Media rights/private-review limitations remain.

## Future synchronization
Use main as the source of stable production gameplay and the testing branch as the sandbox. Keep production's checked-in ledger synchronized only with the production project. Review live test revisions and export approved content before bringing it into production; never overwrite production database histories with test histories. Content Releases and Category Blueprint tooling remain future work.
