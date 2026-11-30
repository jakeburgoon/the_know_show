# The Know Show v1.16.2 — Setup progress and pacing

Install over v1.16.1 on main. Finish active shows before deploying. Upload the files in this ZIP using their existing paths. No Supabase migration or environment-variable changes. The question bank is not included or modified. Existing library-sync prebuild safeguards remain enabled.

## Changes
- Host wizard: six equal-width responsive segments on one line; completed steps gold, current step gold with an outline, remaining steps muted. Clear step number without the redundant percentage.
- Regular answer results: 4 seconds correct answer / individual results, then 2 seconds updated standings (6 seconds total, previously 8.5 or 12 seconds).
- Final Word results: 7 seconds answer / individual results, then 3 seconds standings (10 seconds total, previously 14 or 17.5 seconds). The Curtain Call is unchanged.
- Remove Total No-Show animation and styles on all displays, including Final Word. Keep the diagnostic all-missed flag for compatibility; it no longer changes timing.
- After a host closes a dispute, regular results resume for 4 seconds and Final Word for 7 seconds. Pending disputes continue to block transitions. Regular written-answer review remains available on the same-round board until a new question opens; the existing round-boundary behavior remains unchanged. Explicit feedback breaks are preserved.
- Timings are server deadlines; polling/network latency may affect visible durations. The timing values are initial design choices for live playtesting.

## Validation
168/168 engine tests and 97/97 UI source tests passed; strict game TypeScript validation and changed-file TS/TSX syntax checks passed. Full Next.js build, actual device layout and live transition pacing not verified locally. Check Vercel build and play a short game, including all incorrect answers and a dispute after returning to the board.
