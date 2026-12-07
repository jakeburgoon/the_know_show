# The Know Show — Content Library Bundle 4

Testing only. Built by overlaying Bundles 2–3 and the workspace and blueprint-scroll patches on the supplied testing branch (2). Assumes all those changes are already installed. No production deployment, question content or gameplay changes.

## Install

1. In Category Lab, export the complete planning JSON and retain it locally. Back up the testing database before migrating (the planning export is not a database restore file).
2. Run `supabase/upgrade_content_library_bundle4.sql` in the **testing** SQL Editor. The transaction updates only Item Format options, their existing assignments and blueprint targets, with original values recorded in editorial history. If the original variable or expected options have been customized incompatibly, the transaction aborts. Review any error before proceeding. Expected original registry: 10 active formats, 7 archived formats, legacyAssignments and legacyTargets both 0. Additional custom options are preserved, so counts can differ. Existing category/question IDs and counts are unchanged. Do not rerun after making intentional subsequent changes to the format menu, as the migration reinstates the approved canonical labels and order.
3. Copy the included source and test files to the testing repository, keeping paths. Commit, push and verify the Vercel preview deploy. No environment variables. No new database table or RPC is needed.
4. Check Variable Lab: ten active item formats, seven archived originals. Check Category Lab blueprint and Question Lab filters. If multiple old formats had targets for the same category and level, their targets are summed. Review any resulting totals against desired depth. All-regular and per-level targets remain separate. Previously saved assignments migrate to their umbrella format. Other variables are untouched. Explicit zero targets are preserved unless combined with a positive target; original details remain in editorial history. No new gameplay interaction is enabled.
5. Open Library Lab. Verify filters, saved blueprint counts, depth gaps, coverage, seasonal counts, category links (including planning-only categories), quality checks, and the existing show statistics view. Test refresh after saving a blueprint in Category Lab. Compare the exported planning JSON before/after. Verify on laptop and phone. The view reuses existing authenticated read APIs; only a migration is required for the format menu. A data error should appear rather than fabricated counts. Refresh after concurrent edits; separate read APIs are not a single transactional snapshot (question watermark mismatch is detected).

## Library Lab scope

- Progress: filtered catalog, enabled regular questions by difficulty, eligible finals, saved blueprint targets, non-offsetting gaps, missing plans, primary Topic summary, category drill-through. Unsaved blueprints are not silently treated as 60-question commitments. Enabled records in disabled categories remain content counts, not live draft eligibility.
- Coverage: choice/boolean characteristics, distributions, applicable question counts, unclassified counts, saved targets, inactive targets. Multi-select values can overlap; do not sum target gaps across dimensions or all-regular and difficulty targets.
- Seasonal calendar: planned recurring windows and enabled live categories meeting regular depth; special events separately. Catalog filters affect both populations. No guarantee of a seasonal offer or assignment to Free/Full.
- Quality checks: missing descriptions, text limits, missing blueprints, inactive targets, disabled question records, assigned verification status. This is metadata reporting, not factual verification.
- Exports: existing complete planning export (unfiltered); includes registry, plans, blueprints, assignments and expansion concepts. Not a complete production release or backup. No production import/publish function, no asset transfer, no question-revision sync.
- Show statistics: existing performance dashboard integrated as a view; no new top-level tab. Other tools unchanged.

## Validation

9 new analytics/source-contract tests, 11 blueprint, 12 metadata, 13 category-management, 217 engine, 137 UI, 9 audio and 4 workspace tests passed (412 tests). Strict TypeScript compilation of the analytics helper and dependencies passed; changed TSX files passed syntax transpilation. The existing exposure UI test now verifies the statistics view inside Library Lab rather than a top-level statistics button. Full Next/Vercel build, actual PostgreSQL execution, authenticated browser behavior and responsive layout still require live testing. No live connection was made.

To rerun the new tests locally after installing dependencies:

```sh
npx tsc --strict --skipLibCheck --module commonjs --target es2022 --outDir .analytics-build src/lib/library-analytics.ts
node --test tests/content-library-bundle4.test.cjs
```
