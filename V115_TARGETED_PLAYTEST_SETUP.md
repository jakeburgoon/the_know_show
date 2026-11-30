# v1.15.0 Preview – Targeted developer playtesting

Install ONLY on `v1.15.0-testing`. This cumulative patch includes the previous image upload / developer playtest update. It assumes the earlier v1.15.0 testing update and Question Editor modal fix are installed. It does not change the permanent question bank, sync ledger, or existing question revisions.

1. If not already applied, run `supabase/upgrade_v1_15_images.sql` in the **testing** Supabase project. If image uploads are already set up, no SQL is needed. No additional SQL for this playtest extension.
2. Extract this ZIP and upload its files to the testing GitHub branch, preserving directories. Commit and check the Vercel Preview build.
3. Open Developer Tools > Question Lab > Developer playtest (or Playtest this question).

## Modes
- Test a Round: choose 1–4 categories, select Round 1 or 2 points and a timer, and optionally override any of the three difficulty slots with a specific enabled question. Leave other slots Random. Choose any available tile; completed tiles are disabled. Return to board after each answer or end at any time. No additional round or Final Word is required.
- Test Questions: select one or up to 24 published questions, sample by category/difficulty, or select Playtest revised questions (up to 24 most recently published, enabled regular questions). Direct question launch preselects the exact question.
- Test Final Word: select one published eligible Final Word question, sample one, or select the latest revised Final Word. Select hints, wager, answer and see the result.

Each session fetches `/api/developer/questions` with `cache: no-store` at launch. That endpoint uses the same published library loader as real games; drafts are not played. Disabled questions and ineligible Final Word questions are excluded; out-of-season categories are intentionally testable. The session pins its in-memory question set until you start another test. The initial practice balance is 3,000 points, with one Double Take per practice round/session. No room is created, no exposure/history data is read or written by the runner, no gameplay statistics or real scores are recorded. Uploaded images use the existing image upload endpoint from the previous patch.

The shared GameControls module is used by ShowRoom and DeveloperPlaytest for board tiles, written answers and one-tap choice submission. The practice runner uses the same individual scoring function and answer matcher, as well as the final hint-selection helper; purchased hints appear immediately with the Final Word question. Eliminated answers stay visible and disabled in the practice UI. The diagnostics after answering show the question ID/revision, accepted answers, base award or wager, speed bonus, assistance cost and net points.

## Smoke test
- Create a one-category board with a known revised question in the medium slot. Open the 300-point tile and confirm the exact published wording/options; use 50/50, submit, return to board and verify the tile is disabled. Check Round 2 points on a new test.
- Select two or four categories; confirm exactly three tiles per category. End early. No full show required.
- Test an exact question using written and choice modes; test aliases, Double Take, paid options, 50/50 and timeout. Check net score details.
- Save a draft without publishing, launch a fresh test and confirm it still uses the previous published revision. Publish and launch again; confirm the new revision appears. Test a new image question.
- Test Final Word: toggle hint selections, check wager ceiling, lock wager and confirm purchased hints and scoring.
- Verify real gameplay independently after the outstanding v1.14.1–1.14.3 merge. This runner is a local individual simulation, not a multiplayer room or a server-action integration test. Some presentation/assistance behavior is deliberately aligned with planned production polish (crossed-out 50/50). Full Next build and browser/live Supabase verification remain pending.

Validation in the packaging environment: 146 engine tests passed, 82 UI source-contract tests passed, strict game TypeScript check passed, and changed TSX transpilation syntax checks passed. No full Next.js build or live browser test was possible with the available dependencies.
