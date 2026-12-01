> Historical release reference. For current installation and latest visual choices, follow V117_STAGE3_REFINEMENT_4.md.

# Stage 3 refinement 2 — Responsive question presentation

Install on the testing branch between shows, after the consolidated v1.17.0 update. This archive includes all Stage 3 refinement 1 files plus this note; it supersedes both prior Stage 3 archives. Preserve paths, check for unrelated newer changes before overwriting, and verify Vercel Preview points to testing Supabase. No new SQL or content assets. The visual design uses CSS and SVG, not generated screenshots or fixed-size screen images.

## Scope
- Regular question reading preview and answering on TV and player view. Warm cream canvas, navy question card, gold metadata, shared circular countdown. TV ring below question; phone ring above it. Long text wraps; image questions use side-by-side TV arrangement where space permits and stacked phone presentation. Responsive width/height-based sizing, minimum touch targets and vertical scroll where necessary; no arbitrary shrinking or hidden content. TV header and actual answer/submission status remain visible. Player advantages remain above the answer entry as in existing gameplay. Device width does not change answer format.
- Countdown uses the original server-derived deadline and pause-adjusted clock; no changes to game engine, audio, bell calibration, reading window, question bank, scoring, or answer mechanics. TV uses shared deadline, player uses private deadline. Preview displays READY, not a running timer. Final Word, host view and developer playtest retain their existing layouts; a separate visual pass can address letter tiles and private hints.

## Verification
107 UI source-contract tests passed; TSX transpilation syntax and CSS parsing passed. Static Chromium layout harness using the actual CSS and representative HTML at 320×568 (written), 390×844 (choices), 768×1024 (image/written), 1280×720 (TV image), 1920×1080 (TV text) found no horizontal overflow. This harness is not the live React app and excludes variable chrome, host tabs, keyboard and scores; scrolling may be needed on short devices/long prompts. Full application TypeScript/build, multiplayer, actual phone keyboards, TV mirroring and live timing remain unverified for this patch; previous engine/audio test results are not new runs.

## Preview checklist
1. Play both written and choice questions, regular and extended time; confirm three-second reading preview, countdown ring and exact bell alignment, pause/resume, 10/5 warnings, and no early answer submission. Check bonus-time players and teams/steals, lock answer, Double Take, See Choices and 50/50.
2. Check short/long text, portrait/landscape images, small phones, tablet, landscape and keyboard-open states. Confirm all controls reachable without horizontal scrolling; vertical scrolling is acceptable where needed.
3. Confirm TV no right rail on questions, audio still playing per settings; check 720p/1080p/4K and actual mirroring. Return to board and results; check Final Word unchanged, reconnect and review navigation.
4. Run full Preview build and library sync; verify before merging to main.
