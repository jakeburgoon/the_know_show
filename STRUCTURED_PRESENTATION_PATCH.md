# The Know Show — Sequencing anchors & estimation sliders (testing)

## Installation
Pull origin in GitHub Desktop, then extract the patch into the matching paths in the testing repository (merge directories, not replace entire directories). Commit and push to testing. Start a fresh show after deployment. This patch is based on Bundle 6 and the Editorial Workflow Patch; reconcile any independent changes in the five included source files. No database migration, new dependency, reimport, or revision publication is required for the existing five Sports pilot questions. The runtime recognizes their original imported permanent IDs; if they were recreated with different IDs, specify the settings on those questions instead.

## Ordering
First and last slots show question-specific labels aligned with the answer tiles in a fixed left gutter. The intermediate slots show a downward arrow. Drag and tap-to-place are unchanged. The already-imported US poll, UK engagement, World Cup titles and Olympic cities questions automatically receive Most popular/Least popular, Highest engagement/Lowest engagement, Most titles/Fewest titles, and Earliest/Latest respectively. Unconfigured questions use First/Last. New items should explicitly include a short `anchors` pair in their interaction:

```json
{"kind":"ordering","options":["C","A","B"],"correct":[1,2,0],"anchors":["Earliest","Latest"]}
```

## Estimation
The already-imported Horace Wilson baseball question defaults to 1800–2000 in five-year increments, initial thumb at 1900. The estimate is shown above the slider; endpoints remain visible. A player must interact with the slider and lock their answer. The server rejects out-of-range/off-step estimates and keeps the actual target private during play. Existing 15/30-year scoring tolerances are unchanged. Other existing estimates without ranges still use numeric entry; newly authored bounded estimates can specify:

```json
{"kind":"estimation","target":1872,"tolerance":15,"unit":"","slider":{"min":1800,"max":2000,"step":5}}
```

To explicitly request open numeric entry, set `"slider":null`. The bounds and increment must be finite, ordered, positive step, on a consistent grid (at most 10,000 intervals), and allow full credit to be reached. Tolerances are independent from the slider range. Both labels and slider settings are preserved in the existing JSON question payload. Metadata stays `sequencing`/`ordering` or `estimation`/`numeric-entry`; no new classifications needed. For now the Question Editor supports these fields in the existing Structured response JSON panel; future import packages can include them automatically. The compatibility defaults are an intentional bridge for previously published question IDs, not a database backfill.

## Verify
In Developer Playtest and a real phone/TV show, open an Olympic host city question and confirm Earliest appears beside the top tile and Latest beside the bottom tile. Drag and tap-reorder. Try the baseball slider (including selecting its starting value deliberately, moving to an endpoint, and locking 1870/1900/1910 for full/half/zero credit). Test actual iPhone touch and keyboard access. No changes to time limits, scoring policy, or automatic timeout behavior. This does not add a graphical estimate result reveal.

Local checks: 217 existing engine tests, 137 UI contract tests, 13 original structured-response tests, 6 new presentation tests, 10 editorial workflow tests pass. Strict game/import compilation and JSX syntax checks passed. The legacy Bundle 5 import suite has 14/15 passing: its final static UI assertion expects `onUnauthorized` to be the first ContentImport prop, while the already-installed Editorial Workflow Patch puts `initialDraftId` first. That mismatch predates this patch. Full Next/Vercel build, live Supabase and actual touch/browser behavior not verified.

```sh
npm run test:engine
node --test tests/structured-response.test.cjs tests/structured-presentation.test.cjs
npm run test:ui
```
