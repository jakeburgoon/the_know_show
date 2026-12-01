# Stage 3 refinement 4 — all-inclusive Preview update

## Install once
This archive is the union of the consolidated v1.17.0 gameplay/soundtrack patch and refinement 3, with the latest approved presentation changes layered last. It replaces the original Stage 3 preview and refinements 1–3. Apply to the repository baseline supplied December 1, 2026, or a branch containing the earlier consolidated update. If the branch has unrelated changes, compare/merge before overwriting. Upload files preserving paths to the testing branch; verify its Vercel Preview points to the testing Supabase project. Deploy between shows. No SQL migrations. The existing database and category/question banks are unchanged. If the consolidated soundtrack is already installed, the seven identical media files need not be uploaded again.

## Included
- Original consolidated update: Final Word reading period and assistance timing, Question Lab and host review navigation, countdown music default Hard and Final Word, three new tracks and replacement 8 Bit cover.
- Stage 3: guided display/audio pairing, private host separation, single-output lease/retry, same-browser reconnection, direct host Green Room music controls, settings review, two rows of four draft cards, 2×2 in-round TV board and right rail, full-screen questions.
- Approved visual refinements: stronger gold question border, larger original logo, solid gold metadata capsule, timer divider, TV-only tapered three-ray flourish, text-only answer choices and existing hint/Double Take icons, room code in lobby/host controls rather than public gameplay.
- Latest changes: streamlined TV draft header with title, chooser or ballot progress and count; Final Word question followed by timer and prominent dimensional tiles. No new mechanics, category art, question bank edits, or redesigned staging/wager/results screens. The exact original logo is unchanged.

## Validation
195 engine, 110 UI source-contract and 7 audio tests pass; strict game TypeScript and modified TSX transpilation pass; CSS top-level parse succeeds. Chromium representative markup using current CSS checked nine layouts (320×568, 390×844, 1280×720, 1920×1080); examples fit TV viewport, short phones may scroll vertically. These are not live game screenshots. Full Next/Vercel build and real-device multiplayer testing are still outstanding; dependencies for full app build are not available locally. No claim of deployment.

## Playtest
1. Confirm Preview connects to the testing database, then test phone-only and shared TV setup, private pairing and audio retry/transfer. Verify no extra seat or privileges. Check music request/queue and uninterrupted playback.
2. Reconnect a player and host, test saved answers, draft selections, scores and large-group private voting. Verify host rejoin code remains accessible.
3. Verify two rows of four draft cards and compact header, selected-by attribution, featured markers, 2×2 gameboard, right rail, and correct round values. Test long category names and descriptions at actual TV resolution.
4. Check question reading preview, ring, 10/5 warnings, exact bell timing, text-only choices, existing icons, small screens and keyboard. Test long text and images.
5. Check Final Word hints/letters stay hidden until reveal after wagers, then question/clock/tiles order, larger tiles, private purchases, answer lock, reveal, and legacy items. Test long multiword answers and visible phrase fragments. Confirm no purchased information appears on TV.
6. Verify full Vercel build and live behavior before merging to main. Retain current production data and reconcile live question revisions with the normal library-sync process.
