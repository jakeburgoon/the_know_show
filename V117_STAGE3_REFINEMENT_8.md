# v1.17.0 — Stage 3, Refinement 8 (cumulative 7 + 8)

Testing branch only. Apply directly over the deployed Refinement 6. This archive includes all 18 files from Refinement 7, using the latest versions where Refinement 8 also changes them. Do not apply the older Refinement 7 ZIP after this one. No SQL, database migrations, question-library updates, or environment-variable changes.

## Refinement 7 included
See V117_STAGE3_REFINEMENT_7.md for the complete details: adaptive avatars and names; neutral avatar placeholder; simplified It's Your Show dialog; aligned Host Controls and settings; written-only review validation; opening Build the Board transition and crossfade; gentler initial music ducking; trial 10% Recall Bonus. No default answer format changes.

## Refinement 8
- Round 1 only: after category selection, the Let's Play transition lasts 7 seconds and explains Recall, Choices, and Speed using the existing stage art, cream cards, navy headers, matte gold bevels, DM Sans styling, and simple Lucide icons. The copy adapts to the configured answer format. Teams see timing rather than an unavailable speed bonus. The existing host Skip intro button and Show instructional sequences preference still work. When disabled and before Round 2, use the ordinary 2.5-second Let's Play transition.
- The supplied Clock and Bell.mp3 is included unchanged as `public/soundtrack/audio/clock-bell.mp3`. The fallback cue works with every genre and is not a selectable soundtrack or a requestable song.
- On questions without dedicated countdown music, the shared audio owner schedules the clock using the server deadline and audio context clock. The recording has approximately 12.08 seconds of ticking before the bell and 3.98 seconds of tail. The bell is aligned to the deadline, not the file end. The same asset works with 20/30-second regular timers and 45/60-second Final Word timers. Question previews do not start the ticking.
- Background music starts the question at 75% of its normal channel gain. During the last ~12 seconds, genre gain falls from .75 to .15, clock gain rises from .05 to .65, then genre gain recovers from .15 to 1 over the bell tail. These are relative channel gains, not measured loudness, and are trial levels. The recording itself also builds in intensity. The host's master volume remains in effect. Early completion cancels the ticking and does not ring the timeout bell; the soundtrack recovers. Pause/resume shifts the server deadline. Dedicated countdown music takes precedence. Countdown music Off does not disable the clock; existing No music/master pause remains silent. The Final Word preparation soundtrack remains a separate future asset.
- Opening music and soundtrack crossfade from Refinement 7 are retained; no extra opening cue is introduced for the instructional screen.

## Installation
1. GitHub Desktop: select the testing branch, fetch/pull, ensure no unrelated pending changes.
2. Extract this ZIP; merge the contents into the existing repository with `ditto [extracted update folder] [repository folder]` (drag folders into Terminal to insert quoted paths). Do not copy an extra enclosing folder. Never apply to main until playtested.
3. Review changed files, commit, push, check Vercel Preview deployment.
4. Start a fresh show. Verify Round 1 instructions and Skip intro; disable instructions and confirm short transition. Check Round 2. Test all countdown settings and both timer presets on phone-host audio and a paired TV. Check early lock-in, pause/resume, reconnect, master volume and cue override. Listen to the bell at 0 and the music recovery; adjust mix after listening if needed.

## Validation and limits
209 engine tests, 123 UI source-contract tests, 9 audio tests (341 combined), strict game TypeScript and syntax transpilation for changed UI modules passed. Audio tests use a simulated Web Audio context and calibrated file timing; they are not a real-speaker measurement. Full Next.js build has not been run (React/Next dependencies unavailable in this environment); Vercel must compile the testing deployment. No live multiplayer or device audio verification and no new browser-rendered screenshots in this update.
