> Historical release reference. For current installation and latest visual choices, follow V117_STAGE3_REFINEMENT_4.md.

# Stage 3 refinement 3 — Branded question screens and TV draft

Install on the testing branch between shows, after the consolidated v1.17.0 update. This package supersedes the previous Stage 3 archives, preserving their connection, audio, reconnection, gameboard and setup changes. If refinement 2 is already installed, only ShowRoom.tsx, GameControls.tsx, globals.css, the two changed UI tests, README, RELEASE_NOTES and this note differ. Keep folder paths. Reconcile unrelated changes before overwriting. Verify Vercel Preview uses the testing Supabase project. No new SQL or content assets.

## Visual changes
- Larger approved logo, gold category/difficulty/points pill and three-ray flourish. Gold line through center of the visual countdown, thicker borders and larger responsive prompt typography. TV question uses a wide panel with countdown below; phone ring above answer area. Room code remains visible in the Green Room and host controls, not in the public gameplay header. Host-only navigation and settings remain accessible.
- Shared multiple-choice form displays words alone without A–D labels. One tap still locks the answer; eliminated options remain visible, disabled and crossed out. Double Take uses the existing overlapping 2× cards; paid 50/50 and Final Word contextual hints keep the lightbulb, See Choices retains the existing list icon.
- Final Word preview and answering adopt the same visual timer and brand design with room for letter tiles. Private hint and letter purchases, extra letter button, answer drafts, wager and timing logic unchanged; TV uses its existing public tiles. Preparation/wager and answer-reveal styling remain unchanged.
- Build the Board TV uses eight equal cards (four across, two rows at TV widths), cream canvas, navy/gold borders, large descriptions, gold selected state, checkmark and chooser attribution. Private ballots remain private. No category illustrations yet; original artwork concept is future direction. Four-panel in-round board remains as refinement 2.

## Checks
109 UI source-contract tests passed. TSX transpilation syntax and CSS parsing passed. Static Chromium preview harness used actual CSS, original logo and representative markup/data (not live React). Nine cases: regular TV text 1920×1080, TV image 1280×720, phone choice 390×844, phone written 320×568; Final Word TV at 1080p/720p, phone at 390×844; draft at 1080p/720p. No horizontal overflow in these examples; all five TV examples fit their viewport; short phone/Final Word may scroll. No actual browser keyboard, host-as-player menus, game state, audio pairing or live game tested. Engine/audio tests not rerun because no engine/audio changes relative to refinement 2; full Next/Vercel build and complete app typecheck are outstanding (dependencies unavailable locally). 

## Playtest priorities
1. Verify public player and TV room-code visibility (lobby only); host can retrieve code under Host Controls. Check player settings and host-as-player music menu / private host view switching. Reconnect to same room.
2. Test written and choice prompts, long prompts, landscape/portrait images, smaller phone, keyboard and 720p/1080p display. Check preview, paused clocks, 10/5 warning states, extra time, answer lock and bell synchronization. Confirm 50/50 choices are still crossed out and disabled; check Double Take and assistance icons.
3. Verify eight draft cards visible, all equal, selected state attributed to correct player/team; voting remains anonymous. Test long category names and descriptions plus audio connected / retry states. Check in-round 2×2 board and right rail unchanged. 
4. Test Final Word on TV and player: no hint or tiles before reveal/wager lock, private letters only visible to their purchaser, preview before timer, written final answer, extra letter purchase, result and reveal unchanged. Check both legacy hint and puzzle items.
5. Confirm native music plays only on selected output, continues or ducks according to current music policy, and bell remains aligned. Verify Preview deployment before merging.
