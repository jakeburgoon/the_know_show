# v1.17.0 — Final Word playtest preview

Apply after Stage 2 refinements and the revision-1 library synchronization patch. Finish active games first. Extract and upload files to the existing repository paths. No SQL migration or new environment variables. The regular question bank, audio catalog, countdown timing and sync watermark are unchanged.

## What is playable
- 79 new-format Final Word candidates, one per current category. 71 text-based candidates are enabled for controlled playtesting; seasonal/category eligibility and exclusion of categories played in the two rounds still apply. Eight visual candidates are disabled and ineligible.
- Previous 82 category-based records remain in the bank for historical reference and old room snapshots. Newly started shows draw from the rebuilt bank, not the archived format. The older 18 standalone fallback records are retained. No database history is deleted.
- The new records are editorial playtest drafts, not a fully independently fact-verified release. Report ambiguities, excessively easy/hard items, and weak or overly revealing hints. Question Lab supports editing and publishing as before. The GitHub backup safeguard is unchanged.

## Mechanics
- Three optional tutorial cards with a non-playable practice example. One contextual hint (500 points, revealed when purchased); up to two random unique letter positions (250 each, hidden until the question); purchases are final. Wager from remaining points. During the question, one extra letter may be bought for 250 unwagered points, even with no prep purchases. Private assistance does not appear on the shared display. Full phrase or missing words accepted where aliases are supplied. Word groups spaced apart; answer in a separate text box; reveal all tiles after results. No individualized accommodations added. Existing automatic Final Word category selection and timer settings are unchanged. Existing snapshots use their legacy hint rules.

## Image review
In Developer > Question Lab, select the **Needs image review (8)** filter. Each candidate is tagged in the list and detail panel, with its specific image requirements. They are excluded from live draws and Developer Playtest. Use the editor to attach an appropriate asset, verify accuracy, source and applicable rights, set image review status to `Image reviewed — playtest draft`, and enable the question and Final Word eligibility before publishing. A visual candidate cannot be enabled and eligible without an attached image and reviewed status. No assets have been cleared by this preview.

## Testing
Use Developer Playtest > Final Word to select a specific enabled question or random question without playing both rounds. Test hint/letter purchases, wager amounts, both countdown settings, full and partial-phrase aliases, word wrapping and reveal. Then try live games with friends/family, including host-as-player, TV and individual devices. The full browser build, mobile layout, actual multiplayer and editorial verification remain outstanding. The local engine tests (185), UI source tests (99), strict game type check, changed TS/TSX syntax and CSS parse checks passed. No full Next.js compilation was possible with the available dependencies. The release check passes against the known revision-1 export, not a new live export.
