# Install v1.14.3 over v1.14.2

Extract the update and upload the files to the repository root on `main`, preserving folders. Commit, confirm Vercel Production is Ready, and start a fresh room. Do not upload these production files over the separate v1.15.0 testing branch; port changes into that branch separately. No SQL, environment-variable or question content changes.

## Smoke test
- Host: choose and deselect featured categories via Topics and search. Selected cards and chips should be solid gold. For nine or more individuals, verify the same selection treatment on ballot picks.
- Individual player: open a question, check Double Take and the hint control above the answer area. Double Take should turn gold and display the doubled base value for this question, then return to its original state when tapped again. Once used, it should be unavailable on subsequent questions in the round.
- With sufficient points and four choices, tap 50/50. Check cost is charged once, the gold control is locked, and all four options stay in their original positions. Two are visibly crossed out and disabled. Repeat with a written player buying answer options first. Check another device is unaffected.
- Final Word: toggle hints on and off before locking the wager. Verify gold selected states, refunds and locked status after committing.
- Test phone widths and TV/player pairing. Category reveal animation is not part of this patch.

## Verification
138 engine tests and 82 UI source contract tests passed. Strict game TypeScript, TSX syntax and CSS parse checks passed. The local environment does not have Next.js/React dependencies installed, so a full Next.js build and real-device layout/interaction testing were not performed. Use Vercel's build and a fresh-room smoke test. If needed, roll back to v1.14.2 and start a new room.
