# The Know Show v1.15.0 — Consolidated Release Candidate

## What is included

This cumulative overlay is built from the archived v1.14.0 source, the cumulative v1.14.2 party patch, the v1.14.3 advantages patch, the v1.15.0 testing patch, editor fix, targeted playtest (which includes image uploads), and Recently Revised patch. It is not a new question bank. It preserves the original checked-in bank and its question IDs. The archive does not contain your live Supabase data or credentials.

- Production improvements: 16 individual seats / 8 teams; turn-based draft for smaller groups and teams; private voting for 9–16 individuals; host-featured categories and Topics search; gold selection states; 50/50 crossed-out choices in their original positions; prominent Double Take and hint controls.
- Preview improvements: published library overlays and pinned catalogs; question editor and drafts; restore by publishing an earlier revision; recently revised; regular and Final Word edits and creation; image upload; three targeted playtest modes with no exposure logging.
- Question selection, featured eligibility and 50/50 use the live pinned catalog; shared board and response components remain available in the developer playtest.

## Stage 1 — Preview now

1. In GitHub select `v1.15.0-testing`. Upload the cumulative overlay preserving folders, replacing matching files. Do not upload to `main` yet. No additional testing SQL is required if the earlier library migration and image bucket are already configured.
2. Wait for the new Vercel Preview deployment to be Ready. Open the new deployment, check home and How to Play, open a Green Room and verify Topics / featured category selection. Check Recently Revised and start a short playtest from a published revision, including the image or 50/50 controls. Check the TV view if accessible. Existing Preview revisions remain in the separate testing database.
3. Export the current published revisions from Question Lab and identify experimental question IDs or titles (including the test Final Word). Do not export or share any credentials. This export supersedes the earlier five-revision file.

## Stage 2 — Prepare production content

Only genuine, approved Preview changes should be promoted. The testing database is not merged with production. Preview revision numbers are local to that database; importing its watermark into a fresh production database would block its initial build. This RC has `src/lib/library-sync.json` with `appliedThrough: 0`.

The one-time import utility (for a maintainer working locally in a copy of the RC, not required for normal host operation) is:

```
npm run library:sync -- --import-preview /path/to/export.json /path/to/approved-question-ids.json
```

The second JSON file must be an explicit array of approved question IDs. It applies only their published revisions to the baseline banks, preserves question IDs, validates coverage, clears Preview-specific revision numbers, and leaves the production watermark at zero. A transferred record is baseline content in production, not a production Recent Revision; retain the Preview export separately for its edit history. If a selected record refers to `/api/trivia-images/<hash>.webp`, the image must be copied from the testing storage bucket, verified against its content hash, and bundled into `public/trivia-images/`. The import utility can fetch it using the testing project's server credentials set only in a local environment, or reuse a verified file already placed at that path. Never put secrets in GitHub or send them in chat. For an upload-only workflow, supply the latest export and approved image assets to the maintainer so a final overlay can be prepared.

## Stage 3 — Production only after final RC/content approval

1. Finish any running shows. Back up the original production database (including question exposure, rooms, feedback and availability); record the current GitHub main commit and Vercel production deployment for rollback. Verify that the selected Supabase project is the ORIGINAL production project, not The Know Show - Testing.
2. Run the included `supabase/upgrade_v1_15_production.sql` in the original project's SQL Editor. The single transaction adds only the library tables, service-only functions and private image bucket; prior migration prerequisites are checked. It does not delete or replace prior game history. Expected first-install output: schemaVersion 1, watermark 0, revisionCount 0, privateImageBucketReady true. If the output is not as expected, stop. Do not run the full schema, split testing setup or copy testing rows.
3. Once the final content overlay is available, upload the consolidated release files to `main` (or merge via GitHub only after resolving any conflicts to the tested consolidated version). Preserve the folder structure, and commit the complete set together. Production Vercel variables remain the original Supabase credentials; Preview variables remain the testing credentials. No new variables are required.
4. Check the Vercel production build. Then verify homepage version 1.15.0, create a two-player real show, select featured categories, test normal gameplay and 50/50, and verify Question Lab, recently revised, image upload and targeted playtest. Check a known imported question in the live library. If the build fails, do not change credentials; report the build error. If production gameplay fails, roll back the Vercel deployment to v1.14.3; the additive SQL can remain, and do not delete any new published records.

## Future updates

Before each production software release, use the production export, not the Preview export, to synchronize the current published question bank and images with the repository. Use `npm run library:sync -- --live` or a complete production export and the production credentials only in the local environment. Commit both JSON banks, downloaded assets and `library-sync.json` together. The production prebuild check prevents a deployment when the production database watermark is ahead of the committed ledger. The testing branch currently has its own sequence; before carrying a future production ledger into Preview, plan a controlled rebaseline of testing with a backup/export, rather than combining the two sequences. Developer drafts and historical uploaded images are not automatically deleted.

## Verification and limits

159 engine tests and 88 UI-source tests passed on the consolidated source, including full 16-player simulation, category voting, live pinned revision selection and 50/50. Strict game TypeScript passed. All 56 TS/TSX source files transpiled without syntax errors. The one-time Preview import was exercised on two explicitly selected records from the earlier five-revision export; excluded records remained unchanged and the ledger remained zero. A local mock HTTP server tested the production guard, Preview allowance, image download and hash, JSON write, and repeat sync. No live Supabase credentials or GitHub access were used. The dependency install did not complete here, so a full Next.js/Vercel build, live multi-device gameplay and the SQL migration against an actual production database remain unverified.

Permanent hard deletion is intentionally not included: disabling is safe and test questions are excluded from promotion; deleting published rows requires a separate revision-watermark and historical-reference design. No future scoring, question-format, Final Word or presentation redesign is included in this release.
