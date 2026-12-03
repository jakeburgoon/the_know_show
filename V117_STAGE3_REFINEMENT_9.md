# The Know Show — v1.17.0 Stage 3 Refinement 9

Testing-only incremental update over cumulative Refinement 8. Finish existing shows before deployment and start a fresh room for validation. No database migration, environment changes, or new media assets. Do not apply to production yet.

## Changes

- Compact It's Your Show introduction, clearer Build the Board wording, four selection stars and count.
- Host Controls uses a separately authenticated overlay snapshot rather than replacing the underlying player/spectator view; closing leaves that view intact.
- Opening logo 7 seconds, player introductions 4 seconds, Round 1 4 seconds, Build the Board introduction 3 seconds. Round 1 instructions 9 seconds after category selection; skip if disabled. Round 2 standings intermission 4 seconds, round introduction 4 seconds, Build the Board introduction 3 seconds, then category selection directly to board. Final Word Let's Play remains. Opening theme overlap follows the ending of the existing theme rather than restarting at the shortened introduction.
- Original logo without side flourishes in opening/closing presentations, Let's meet the players heading (teams adapts), cream and navy point panels matching the tutorial with three compact columns. Trial Lobster for selected standalone stage headings, DM Sans for functional text.
- Wider-screen Double Take/See Choices controls and answer entry, two-column choice layout on wider screens, and scroll newly requested choices into view only as needed. More question reveal spacing.
- Final Word: Want some help?, individual ordered letter purchase tiles, 1,000-point hint, 250-point letters. Answers with 10–14 letters allow two advance letter purchases; 15–24 allow three. One extra letter may be purchased during the question using uncommitted points. Server selects and stores one randomized nonadjacent sequence before wagering; everyone receives the same prefix for their purchase count. Reveal assistance only after the question appears. Capacity is guarded for out-of-range legacy answers. Sequence stays private; player snapshots contain only their earned positions after reveal.
- Clear word gaps and word wrapping, improved wagering contrast. Final standings and host rematch/new show actions share a compact closing viewport; long standings scroll independently. Preserve winner celebration, avatars, and music.

## Install

Extract the ZIP and merge its contents into the root of the local testing-branch repository already running cumulative Refinement 8 (macOS: `ditto "/path/to/extracted-update" "/path/to/local-repository"`). Review the GitHub Desktop changes, commit, push the testing branch, and verify the Vercel Preview build. No SQL required. Do not replace the full repository with this incremental archive.

## Verification

212 engine tests, 126 UI source-contract tests, and 9 audio tests passed (347 total); strict game TypeScript passed. Sixteen representative Chromium CSS fixture checks passed (320x568, 390x760, 768x900, 1440x900; round cards, word gaps, two-player and sixteen-player standings). These are isolated layout fixtures, not the full running React application. The npm registry was unreachable, so the full Next.js build, actual online Lobster font rendering, real room synchronization, audio and device-specific interactions still require Preview validation.

## Preview playtest checklist

- Confirm Vercel build and launch a fresh show. Test the compact featured panel on phone and laptop.
- Open and close Host Controls in host-as-player and paired spectator modes; check for flashing, scroll jumps, audio interruptions, and review navigation.
- Verify both round sequences, optional instructions and music crossfade with fast category selection.
- Test See Choices auto-scroll and larger controls on phone, tablet and laptop; confirm reduced-motion behavior.
- Confirm the two letter tiers, private hidden purchases, same reveal prefix across players, nonadjacent positions, reconnect persistence and in-question extra purchase affordability. Check hints and word gaps on all screens.
- Confirm winner screen, final standings, visible host rematch/new show controls and long-roster scrolling. Review trial Lobster headings in the real browser before adopting them permanently.
