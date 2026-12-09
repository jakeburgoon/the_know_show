# The Know Show — Editorial workflow patch (after Bundle 6)

Testing only. Requires Bundles 1–6 and existing database migrations. No additional SQL, no environment variables, no content re-import. This patch does not itself publish, disable, reclassify, or add any questions.

## Install
1. Fetch/pull the testing branch first. Ensure no unrelated uncommitted changes. If you independently edited any of the files listed below, merge rather than blindly replace them.
2. Extract the ZIP and copy the `src/` files into matching paths in the testing repository. Copy the optional test and this readme if desired.
3. Commit/push, verify the testing Vercel build, then sign in to the developer portal.

## To Do
The default developer landing page is now To Do. Existing tabs remain accessible. Use the category selector to focus on Sports. Draft approval and blocked drafts appear first, with direct links to the existing tools. Categories with saved blueprints, live enabled categories and active/approved plans are tracked by default; future proposals can be included explicitly. Category tasks are derived from saved plans, published depth, saved targets and missing descriptions. Question quality counts distinguish explicit verification review assignments, missing characteristics and image-review flags; historical ineligible Final Word records are excluded. Feedback count is global. No separate task table or completion bookkeeping. Refresh tasks or revisit the page to recalculate; failed data sources are labeled rather than showing false zeroes.

## Batch approval
Open To Do > Sports > Review batch, or expand Saved drafts in Question Lab. Choose category and draft type (new questions, revisions, retirements/disabled drafts). Select all eligible or choose individual rows. Optionally reveal answers or review/edit a question. The prefilled reason is editable and is appended to the original draft reason in publication history. Publish selected and confirm once. The server retrieves the saved payload, compares its update timestamp and existing library revision, then uses the same validation and publication RPC as individual edits. Batch action is blocked on Vercel production. It also rejects revisions that would newly make an enabled category unplayable. Staged drafts are not included; they must first be unblocked and promoted by Content Import. Feedback reports are not auto-resolved. A publication is not a factual verification or production release.

Each draft is a separate publication, not an all-or-nothing database transaction. On first failure the batch stops, reloads the saved list, and reports successful publications and the error. Do not edit drafts from another window while a batch is underway. If a request is interrupted, refresh and inspect the current bank before retrying. Existing bank watermark protection remains in place, but no new transactional lock on concurrent draft edits has been added. Active shows keep their pinned library. Playtest published batch opens existing Developer Playtest with successfully published enabled regular question keys; Final Word is tested separately. Playtest does not alter performance data.

## Expected Sports check
Your latest screenshot shows 12 saved drafts. Assuming they are still present and unchanged, selecting Sports / New questions should show 12 eligible drafts. The three image-blocked records remain in Content Import until their assets are supplied. Do not publish retirements before replacement questions. The batch does not alter verification statuses. Existing planned depth and coverage use published questions, not staged drafts.

## Files
- `src/app/developer/page.tsx`
- `src/app/api/developer/questions/route.ts`
- `src/components/DraftBatch.tsx` (new)
- `src/components/EditorialTodo.tsx` (new)
- `src/components/LibraryLab.tsx`
- `src/components/ContentImport.tsx`
- `tests/editorial-workflow.test.cjs` (optional test)

Validation: 10 new tests (mocked API and UI contracts) and 137 existing UI-contract tests passed on reconstructed source; all 6 changed TypeScript/TSX files passed syntax diagnostics. Full Next.js build and live browser/DB testing are not performed here. Run `node --test tests/editorial-workflow.test.cjs` and `npm run test:ui` after installing project dependencies. No changes to gameplay or the estimation slider in this patch.
