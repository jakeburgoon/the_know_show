# v1.17.0 — Stage 2: live native soundtrack preview

## Install on the preview/testing branch

Prerequisites: v1.16.4 and the v1.17.0 Stage 1 native audio package (the latter supplies `public/soundtrack/`, the Soundtrack Lab and its CSS). This patch does not include those media files again. Upload all files in this archive to the same branch, preserving paths. No SQL migration or new environment variables. The existing room JSON snapshot stores the additional optional audio state; older snapshots fall back to the selected starting track. The existing question-bank synchronization prebuild remains enabled.

Wait for Vercel to finish compiling before starting a new room. Do not deploy this preview to production before a real multiplayer audio playtest. The separate testing Supabase project must already be configured. If Vercel Deployment Protection prevents joining from another phone, use the existing preview access procedure.

## Phones only

1. Host a new show. Choose any of the ten native soundtracks in Set the Mood; or choose No music. In the Green Room, tap Enable audio on the host device once (browser autoplay restrictions).
2. Join from another phone, open the music-note menu, choose a track, then Add to queue. The currently playing track should continue. A player can have one pending request. Requested tracks play first, then the automatic genre rotation (no automatic repeats until a cycle is complete). The request menu closes on success.
3. The host can pause/resume, skip, change volume, choose a different track, remove a request, clear requests, or disable requests. No music and Pause music silence both soundtrack and countdown audio; they never pause the game timer. The host may intentionally interrupt the current song by choosing a new track or skipping.
4. Play a question. The soundtrack fades and pauses during the category introduction. The countdown cue is aligned backward from its calibrated closing strike; the question preview and timer rules remain unchanged. The genre song resumes at its saved position after an early-answer fade or natural countdown tail. Neither music nor audio failures delay game transitions.

## Shared TV

1. Select shared TV in setup. Open the TV display as usual on the intended audio device.
2. In the host's Green Room, generate the private TV audio code. Enter it on the TV display and tap Enable audio. This code is separate from the public room code and does not grant host privileges. It expires after five minutes and is consumed on use.
3. Host controls now remotely manage the TV audio. Check that the music persists when results/leaderboard/Curtain Call hide the sidebar, and when changing host/player views. Ordinary player phones do not produce soundtrack audio.
4. To move audio to another device, disconnect the previous audio device. The lease may take up to 15 seconds to expire before a replacement can claim it; this avoids simultaneous playback after connection loss. A refreshed or disconnected TV may need a new code. If the browser suspends audio, tap Retry audio (and re-pair if necessary).

## Countdown calibration (initial estimates)

| Track | Strike marker (seconds into decoded audio) | Timer |
|---|---:|---:|
| Pressure Countdown 20 | 24.10 | 20 |
| Pressure Countdown 30 | 32.10 | 30 |
| Final Word Countdown 45 | 44.90 | 45 |
| Final Word Countdown 60 | 59.90 | 60 |

These markers are based on the closing transients/decay in the supplied waveform/spectrogram, not a by-ear confirmation. Adjust `bellAt` in `src/lib/native-soundtrack.json` if playback reveals a small offset. Audio is scheduled from the server deadline, using the same estimated server clock as the visual timer. The 20-second recording starts partway into its introduction so the strike lands at zero after the three-second question preview; the 30-second recording begins during the preview. Final Word begins at the question, with any necessary wait/seek. Extra-time accommodations align the shared cue to the last authorized room deadline (team mode uses the current team's actual deadline). The clock, answer validation and result timings remain authoritative even if audio fails. Early completion stops the cue; a natural timeout permits its decay. Pausing the game stops the cue and recalculates its position from the shifted deadline on resume. Some browser/device/network latency is unavoidable; verify by ear.

## Test checklist
- Start both timing presets, confirm the strike at zero on standard/extended regular and Final Word questions, and check early submission and host pause/resume.
- Confirm actual player requests, FIFO, one pending per player, host controls and volume.
- Confirm single-output playback in phones-only and shared-TV shows, and no interruption when the sidebar is parked or menu closes.
- Test device disconnection/reconnection, paused/blocked audio, and room rematch.
- Test actual Vercel compilation. The local environment lacks the installed Next/React/Supabase dependencies; npm registry resolution failed, so full build/typecheck and browser playback were not completed here. Engine tests (179), source UI tests (99), soundtrack/transport tests (5), strict game/audio transport TypeScript checks, modified UI syntax and CSS parsing passed. The audio transport test uses a simulated Web Audio context, not a real browser.

The original 30-second opening and one-minute closing theme remain reserved for the forthcoming presentation integration. They are accessible in the Soundtrack Lab but are not yet played automatically in live shows. The TV display facelift and full connection onboarding are also later stages. No questions, scoring, category selection or final-word mechanics were changed. The Soundtrack Lab can now be opened from the Developer menu.
