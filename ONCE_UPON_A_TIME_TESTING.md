# The Know Show — Once Upon a Time testing update

Apply to the existing v1.15.0-testing branch, after the Gameplay and Editorial Simplification update and its build fix. This is a changed-file patch, not a replacement repository. Package version remains 1.17.0. No new SQL migration; relies on the previously installed editorial simplification migration.

## Changes

- Register the existing planned category `plan-once-upon-a-time` in the playable category registry and taxonomy. The checked-in category contains no questions; live content comes through the separate content import. This is a targeted category registration, not general support for activating all planning-only categories.
- Content Import accepts JSON or ZIP with exactly one JSON entry (stored or deflated, with size/checksum validation). Upload the **content ZIP**, not this software patch.
- Staged drafts can be reviewed and marked for verification on publication, including completed artwork. Upload, describe, review the question/source/answers/artwork, check the review box, and approve. Verification is applied to the published revision via the existing receipt workflow. Uploading alone never verifies a question.
- Ordering interactions update position during pointer drag; neighboring rows animate to their new positions. Touch and mouse use pointer events; taps and keyboard activation remain available. Cancel restores the original ordering. Matching retains existing drag-and-drop behavior.
- Action-specific question approval and batch controls distinguish publication, revision, retirement and restoration. Verification-only editing has a contextual action. Batch operations are still sequential.
- Final Word puzzle questions retain their one paid contextual clue; player-facing terminology and icon use clue/magnifying glass. Internal `hint` fields/actions are preserved, along with existing letter-reveal and wager rules and compatibility for legacy questions/rooms. Existing legacy clues are not automatically rewritten or migrated; review them during category audits.

## Deployment

1. Back up/export current editorial planning and published revisions. Pull the latest testing branch in GitHub Desktop.
2. Extract this ZIP and copy its files into that repository, preserving paths. Review the diff, commit and push to the testing branch. Confirm Vercel build/deployment succeeds before importing.
3. Developer Portal → Library Lab → Content Import. Load Once-Upon-a-Time-Content.zip (or its JSON). Expect 43 ready and 5 staged; no other blockers. Use Import & publish ready questions. If counts differ or optimistic concurrency rejects a change, stop and review rather than blindly overwriting live edits.
4. Confirm 40 playable regular questions (13/13/14) and three Final Word entries. For the five missing images, use the staged editorial queue and its artwork specifications, review the completed question and check verification before publishing. Then confirm 15/15/15 and 3 Final Word.

## Validation performed

Reconstructed repository from the supplied testing archive and subsequent patches. Strict TypeScript compilation of the importer, eligibility, ZIP reader and game engine passed. Changed TS/TSX files checked with TypeScript transpilation for syntax. Actual importer `prepareContentImport` run against December 11 planning and revision exports (watermark 78): 43 ready, 5 staged (Needs image only); 43 verification-on-publish, 5 deferred. Simulated publication and strict playability of 40 regular + 3 Final Word passed. All five staged artwork/verification promotion simulations passed. ZIP reader successfully loaded the new content ZIP, prior Sports Pilot 3 ZIP, stored ZIP, and JSON; rejected ambiguous and corrupted ZIP. No live database writes or browser sessions occurred. Full Next.js typecheck/build and actual mouse/touch behavior require testing in the deployed app (React/Next dependencies unavailable in the offline environment).

## Playtest checklist

- Upload JSON and ZIP; preview counts, no duplicate category, published vs staged totals.
- Drag ordering up/down across multiple rows on phone and laptop; verify smooth movement and stable order on release, tap-to-reorder, cancellation, explicit Lock answer. Test matching as regression.
- Review saved new/revision/retirement/restoration drafts and context-specific labels, including verification-only updates.
- Complete a staged image and verify on publish; check To Do and Question Lab statuses. An unchecked review must not grant verification.
- Test all three new Final Word puzzles, clue label and icon, private clue cost/timing, letter counts, variants and wager scoring. Confirm legacy rooms remain compatible.
