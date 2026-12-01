# The Know Show v1.16.4 — Question Preview & Compact Category Draft

Apply this cumulative patch to v1.16.2 or v1.16.3. It supersedes the earlier v1.16.3 ZIP. Finish active rooms first, extract the ZIP and replace files in their matching directories on main. No SQL migration, environment changes, audio assets or question-bank changes are included.

## Question preview
- In recall-first shows, the original 2.5-second category and point-value introduction is followed by a separate 3-second question preview (including the image, if present). No answer, options, timer or assistance controls are exposed during this phase. The server still rejects premature submissions, drafts and assistance purchases.
- The 20/30-second answer deadline and speed bonus start at the shared end of the preview; pause/resume shifts the deadline. Clients request a refresh at both preview boundaries as well as normal polling. Actual visible timing can vary slightly with polling, network latency and image loading.
- The two-stage preview is shown in player, host and shared-TV views. Developer Playtest retains its manual category/point-value introduction followed by a timed three-second question preview. Legacy answer-format rooms retain the former introduction. Final Word, team steals, scoring and result durations are unchanged.

## Compact category draft
- Retains eight offered categories and four selections; no selection engine change.
- Phone layout uses two columns, desktop four, and TV uses four columns on wide screens. Smaller header, integrated selection progress, concise chooser/ballot status, and no Classic/Creative category labels. Selected turn-based categories remain in their original grid positions, marked gold with a check. Host-featured labels, full descriptions and voting mechanics are preserved.
- Scrolling remains available where long category descriptions, small viewports, browser zoom, host controls or accessibility settings require it. The layout still needs actual device verification.

## Deferred roadmap idea
Your Specialty: a future pre-draft power-up that adds a specific eligible category to the next draft, not automatically to the board. Consider once-per-show availability, no repeat categories in the current show, minimum eligible bank depth, and account-based specialty cooldowns once accounts exist. Topic-based random selection and guaranteed-board selection remain alternatives. Not implemented in this release.

## Local verification
172 engine tests passed (including preview permissions, shared timing and pause/resume); 99 UI source tests passed. Strict game TypeScript check, modified TS/TSX syntax checks passed (CSS unchanged from v1.16.3). Full Next.js build, browser rendering and live multiplayer testing were not run because the complete application dependencies and live environment are unavailable here. Verify Vercel deployment and use a new show to test phone/TV synchronization, long/image questions, voting and team mode.
