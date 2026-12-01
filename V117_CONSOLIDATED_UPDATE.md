> Historical release reference. For current installation and latest visual choices, follow V117_STAGE3_REFINEMENT_4.md.

# v1.17.0 — Consolidated Final Word, Review & Soundtrack update

Baseline: GitHub `main` at e3b6f23aa4d67d5df0056ea2f71dc565083eda7b (the uploaded repository). This supersedes the pending Final Word/Review Navigation and Countdown Default patches; do not upload those older patches afterward. It is a changed-files-only patch, not a full repository.

## Install

1. Extract this ZIP locally.
2. Copy/replace its files in the corresponding folders of the repository, preserving the paths exactly (`src`, `public`, `tests`, and this root-level note). Commit to `main`. Do not delete other repository files. If using the GitHub browser, upload each changed folder's contents into the matching repository folder; do not put everything in the root.
3. Let Vercel deploy the commit, then start a fresh room. No SQL, environment variables, question-bank imports, or audio calibration changes are needed.

## Changes

- Final Word: paid hints and letters remain private and hidden until the question appears; three-second reading window before the full 45- or 60-second answer timer. Answer submissions, draft saves and extra purchases are server-gated until answering starts. Pause shifts the timer and cue together. Exposure history records question reveal time. Developer playtest and guide match the sequence.
- Countdown music: default Hard questions and Final Word. Easy/Medium retain the existing quieter genre soundtrack. Explicit host preferences persist for rematches; no bell marker, gain, or audio transport changes.
- Review: regular and Final Word host review panels include question prompt, image if present, correct answer, and every player's response. Review notification switches to host view and scrolls to the panel; disputed entries remain highlighted, and prior automatic return behavior is preserved. Question Lab waits for the exact reported question after loading, scrolls to its preview/edit controls and shows a missing-question message instead of choosing an unrelated question.
- Soundtrack: adds Ancient Worlds, Ragtime & Early Jazz, Spaghetti Western with supplied MP3 and WebP art, replaces only the 8 Bit WebP cover. Thirteen selectable genres; six existing cues remain separate. New tracks are available in setup, host library, player requests and rotation. Gospel Choir and Halloween remain unreleased art.

## Validation

188 engine tests, 100 UI source-contract tests, six audio tests and strict game TypeScript validation passed. Changed TS/TSX source also parsed with the TypeScript parser. The previous ZIP bytes were inaccessible, so these changes were reconstructed from the supplied repository and the recorded prior update behavior. Full Next/Vercel build and real-device browser navigation/audio testing were not performed in this environment.

## Playtest

- Start a new room: confirm Music Settings defaults to Hard questions and Final Word. Try an Easy, Medium and Hard question with music enabled. Confirm the hard bell remains synchronized.
- In Final Word buy a hint and letters. Verify no clue text or letter tiles before wagers are locked; on reveal, verify question and assistance together, followed by the reading period and full answer timer. Check the bell at zero. Try a pause during reading.
- Request a disputed answer from a player, review from the host's Player View; verify scrolling to top of review panel with prompt and all responses; resolve and verify return. Repeat for Final Word. Open a feedback report in Question Lab and verify the exact question and Edit question button are in view.
- Play/queue the three new songs; confirm their covers, and confirm the 8 Bit track uses the replacement cover.
