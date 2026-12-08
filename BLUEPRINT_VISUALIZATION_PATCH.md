# Category Blueprint visualization patch

For the testing branch after Bundle 5 and Blueprint Scroll Patch. Only `src/components/CategoryBlueprint.tsx` changes; no SQL or dependencies. Pull any remote changes first, check whether this component has been independently edited, then copy the replacement file into the same repository path, commit and push. Do not copy this readme if you do not want it in the repository.

- Depth bars, actual/target/remaining counts, overall regular progress (Final Word separate).
- Default view selects the first active dimension with a configured target, otherwise a category-specific or first available dimension.
- Select a characteristic and All regular / Easy / Medium / Hard. The horizontal chart uses a shared scale and shows exact counts, target shortfall or surplus, and unclassified count. Missing target is not an explicit zero. Untargeted dimensions display actual counts only. Existing published enabled questions and unsaved target edits use the existing coverage calculation.
- Click a nonzero existing count to open Question Lab with the existing filter navigation. Target editing and all configured targets are expandable. Save/discard behavior and automatic scroll on dimension selection retained.
- No changes to question records, metadata, blueprint persistence, gameplay, Library Lab or SQL.

Validation performed: TypeScript TSX syntax transpilation passed. Existing coverage module strict compilation passed; actual Sports export and baseline import reproduced 8/8/8 regular depth, 2 eligible finals, 16/1/1/4/1/1/0 subarea counts, 0/8/8/5/6/7/8 gaps, no unclassified subarea records, and correct totals for both category dimensions across all four difficulty views. Full Next/Vercel build and browser verification not performed.

Smoke test: open Sports blueprint, confirm default chart and 24/60 progress; switch to Sport (no targets), select Easy (8 total), click a nonzero count, return and expand edit targets; verify change/discard/save behavior and that zero differs from blank. Check narrow laptop/phone viewport and other categories.
