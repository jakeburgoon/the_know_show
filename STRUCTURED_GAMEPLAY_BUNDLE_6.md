# The Know Show — Bundle 6: Structured Gameplay (testing)

## Install
1. Pull origin in GitHub Desktop on `v1.15.0-testing` before copying files. This is a source-only patch based on the last supplied testing repository ZIP and Bundles 1–5. If you edited any of the included files independently, reconcile those changes rather than blindly overwriting them. Category Blueprint visualization and unrelated art assets are not touched.
2. Extract and copy `src` and `tests` paths into the matching repository paths (merge directories, not replace entire directories). Commit and push. No Supabase migration or new dependencies are required: interaction data lives in existing versioned JSON question payloads. Do not deploy to production yet.
3. After the preview build succeeds, go to Library Lab > Content import and load `Sports-Pilot-1-Import.json` (separate download). Validate & preview should report 12 native drafts, 3 staged drafts (Needs image), 120 assignments. This assumes the Sports baseline package was applied and IDs/revisions have not changed. Import does not publish.
4. In Question Lab open the saved drafts and use Preview to exercise the interaction. Publish only reviewed questions into testing. Developer Playtest also supports published structured questions. Then play a real two-device show to check touch dragging, timers, hint suppression, score reveal, Double Take, team mode, shared TV and connection changes. Test on your iPhone and desktop.
5. After publishing new medium questions, optionally import `Sports-Proposed-Retirements.json` (separate download). It proposes eight disabled revisions, not deletions. Publish individually only after reviewing. If any record changed since the export, the importer should reject stale revision. Do not publish all retirements first; only three Medium questions would remain and the board minimum is four per difficulty.

## Mechanics and provisional decisions
- Binary: exactly two choices, one tap locks, full or zero credit.
- Ordering: three or four options; pointer dragging (mouse/touch) or tap-to-select then tap destination. Full credit for exact order; otherwise zero. Options shuffled deterministically per player on the server.
- Matching: three fixed premises, four responses, one unused distractor; pointer drag or tap-to-place. Correct matches earn one-third base each, rounded to nearest whole point. Each response can appear only once.
- Estimation: numeric entry. Per-question positive tolerance; within tolerance full credit, within twice tolerance half credit, otherwise zero. Tolerance visible but target private.
- Multiple-select: five or six choices, two or three correct; exact set for full credit. Number required displayed; no bonus or penalty for selecting order.
- Structured formats override global written/choices setting. No paid See Choices or 50/50, recall/speed bonuses, or answer disputes. Double Take doubles available base award in individual mode. Teams receive usual half-base steal award after a zero-credit first response; any partial or full credit closes the turn. These scoring decisions are provisional for playtesting.
- Matching/ordering/multiple-select have a 30s minimum (longer host settings and accommodations still apply). Binary/estimation use host timer. Structured tasks require explicit submit; incomplete/unsubmitted arrangements time out with no credit. They are not autosaved like written answers. No countdown during private untimed editor preview. TV displays the prompt and timer; interaction tiles are on player devices. Existing Final Word and ordinary questions unchanged.
- Place the Pin, full spatial scoring, image reveal animation and flexible per-format timing controls are not included.

## Package schema
For a regular draft, include top-level `interaction` (or `payload.interaction`):
- `{kind:"binary", options:["A","B"], correct:[0]}`
- `{kind:"ordering", options:["C","A","B"], correct:[1,2,0]}`
- `{kind:"matching", premises:["P1","P2","P3"], options:["R4","R2","R1","R3"], correct:[2,1,3]}`
- `{kind:"estimation", target:1872, tolerance:15, unit:""}`
- `{kind:"multiple-select", options:["A","B","C","D","E"], correct:[0,2]}`
Indices are zero-based. Payload answer must exactly match derived display: ordering joins with ` → `; matching uses `premise: response` joined by ` · `; binary/multiple-select joins correct choices by ` · `; estimation is target plus space and unit if nonempty. For structured questions use empty aliases and distractors. Item format, response method and scoring metadata must match the interaction. Unsupported/unknown interaction kinds remain staged. Existing image and category blockers remain in effect. The editor can inspect/edit structured JSON under an expandable panel; preview reuses the same player component. Source citations and image requirements are also included in `Sports-Pilot-1-Review.md` (separate download).

## Local validation
Last local results: engine 217/217, UI contracts 137/137, structured response tests 13/13, Bundle 5 import tests 15/15, pilot fixture test 1/1. Strict TypeScript compilation of game and content-import modules passed; JSX syntax checks of changed components passed. Full Next.js/Vercel build and actual touch/browser interaction not verified locally (no installed application React/Next dependencies or live Supabase connection).
Run after dependencies installed:
```
npm run test:engine
node --test tests/structured-response.test.cjs
npm run test:ui
npx tsc --strict --skipLibCheck --module commonjs --moduleResolution node --target es2022 --esModuleInterop --resolveJsonModule --outDir .import-build src/lib/content-import.ts
node --test tests/content-library-bundle5.test.cjs
# Optional: path to folder containing both original exports, baseline import, pilot import and retirements
KS_EXPORT_DIR=/path/to/exports node --test tests/sports-pilot-import.test.cjs
```
