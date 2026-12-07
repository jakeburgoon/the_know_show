# Content Library — Step 1: metadata foundation (testing only)

December 6, 2026 | Base: supplied `the_know_show-1.15.0-testing (1).zip`, app version 1.17.0.

## What this update does

An additive, private metadata registry with stable IDs for variables and values. Each variable has a name, scope (category or question), type, display order, optional filter flag and archive flag. Choice and multi-choice values have independent stable IDs, labels, order and archive flags. The model also recognizes text, number, boolean and date variables, if later useful. All editorial assignments start optional; no questions are classified automatically. The assignment table is intentionally empty and read-only to the app for this milestone.

Initial variables: Thinking Skill, Item Format, Presentation Medium, Response Method, Scoring Method, Verification Status, Category Type. Scoring Method starts non-filterable as an example; all other initial variables are filterable. These flags are configuration, not actual filter UI yet. Presentation Medium allows multiple selections. All initial labels and values are editable planning vocabulary, not a game rules registry. Future formats such as Place the Pin are labels only, not playable mechanics.

Category ID, native difficulty/level, actual media assets, enabled state, source fields and actual response/scoring behavior remain authoritative in the existing bank/game system. No duplicate native difficulty field. Category-specific subareas and category-level targets will be added with the Category Library and Category Blueprint. Individual questions will have **Question Characteristics**, not Question Blueprints. No new gameplay formats, category moves, question edits, visibility changes, player features or changes to the library sync watermark.

A private read-only endpoint (`GET /api/developer/metadata`) returns the registry, including archived values, for future developer UI. The TypeScript model validates registry shape and prospective assignments; the database enforces basic IDs, types, uniqueness and variable/scope relationships. Before enabling writes, implement authenticated mutation endpoints, server-side subject existence and value validation, safe rename/archive and concurrency/revision safeguards, and include metadata in the selective content export/import workflow. Do not use manual SQL assignment writes as a substitute for that workflow. The current question export does not yet include this new metadata.

## Install on testing

1. Keep the original branch archive and back up the testing database as appropriate. In GitHub Desktop select the existing testing branch (whether renamed `testing` or still `v1.15.0-testing`). Verify Preview's environment variables point to the **separate testing Supabase project**; do not change Production settings. No new environment variables.
2. Open the **testing** Supabase SQL Editor and run the entire `supabase/upgrade_content_metadata_step1.sql` file from this package. The migration is additive and transactional. On its first successful run the verification result should show `schemaVersion: 1`, `variables: 7`, `options: 43`, `assignments: 0`. If not, inspect the result before deploying. Do not run initialization/reset SQL. Re-running this step preserves existing rows and labels, but is only intended before later metadata write migrations (it deliberately sets read-only grants).
3. Extract the changed-files ZIP into the root of your local testing checkout, keeping paths intact and replacing `package.json` only if your checkout matches the supplied baseline (otherwise merge the new `test:metadata` script). Review the five changed/new implementation files plus this guide; commit and push to testing. Do not merge into main or promote the Preview deployment to Production. No bank or asset upload is required. App version stays 1.17.0 because this is a developer-only foundation, not a gameplay release.
4. Check the Vercel Preview build, open `/developer`, and sign in with the existing developer password. In the same browser and Preview domain, open `/api/developer/metadata`. You should see JSON with `schemaVersion: 1`, seven variables, and their options. Search for `item-format` and `place-the-pin`. In a separate signed-out/private browser, the same endpoint should return HTTP 401. A 503 while signed in means check the testing migration, environment mapping and Preview logs. Do not expose credentials.
5. Return to the developer portal and check existing Question Lab, category availability, revision export and a test game. Their behavior should be unchanged. No new management panel is expected in this step.

## Verification and limits

- `npm run test:metadata`: 12/12 tests passed; strict TypeScript compilation of the new pure metadata model.
- Existing UI source-contract tests: 137/137 passed; audio tests: 9/9 passed.
- Existing engine suite: 217/217 passed after supplying available local Node type declarations using `--typeRoots` (normal repository dependencies were not installed in this environment).
- The full Next.js build, actual database migration, authenticated browser request, Vercel deployment, and real gameplay have not been run here. SQL and route tests are source-contract checks, not a live database integration test.
- No live services, GitHub branches, question banks or production data were modified. This is a changed-files package based on the supplied testing archive, not the current remote branch.

## Step 2

Add a compact Manage Variables screen to the developer portal, with add variable, add/rename/reorder/archive value, filterable toggle, and a simple distinction between category and question fields. Implement controlled write validation and metadata revisions/export before relying on editorial data. Keep options minimal; advanced settings only when there is a real need. Then build Category Library and configurable category-level blueprints.
