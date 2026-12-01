# v1.17.0 development — Stage 1: native soundtrack library and isolated audio lab

This is a **testing-branch development package**, not the v1.17.0 production release. Apply to a branch based on the current v1.16.4 files. It leaves room logic, Suno live-room playback, question bank, version labels, and Supabase unchanged. The existing `/music-test` experiment is replaced with the native audio lab. The new static audio/art files are served from `public/soundtrack/`; they are not protected by the developer password. Keep this branch/deployment private or protected while evaluating distribution rights.

## Installation and testing

1. Create or update a separate v1.17.0 testing branch from v1.16.4 (keep `main` unchanged). Use the existing separate testing Supabase environment for preview deployments as appropriate; this lab itself does not call Supabase.
2. Extract this ZIP and add all files at their listed paths. Do not delete the old `public/soundtrack-art` or Suno catalog: live rooms still use them at this stage.
3. Commit and deploy the preview. Open `/music-test` on the preview URL.
4. Select a genre track. Check matching cover, playback, pause/resume, volume, next song and automatic advance. Hide the library while playing; music should continue.
5. While a genre plays, start each countdown cue. Observe the independent 20/30/45/60-second countdown. Listen at zero, then end the cue or let the file finish; the previous genre should resume from where it stopped. Try ending a cue early. The lab intentionally allows the tail to play, so timing can be evaluated; this is not an approved live-room tail policy.
6. Test intro and closing themes, phone Safari/Chrome and the TV browser. A browser user gesture is required to initiate audio; automatic continuation can still be blocked by browser policy. iOS may require hardware volume controls.

## Catalog design

`src/lib/native-soundtrack.json` is the manifest with stable identifiers, source filenames, paths, measured file durations, cue types and timer durations. `native-soundtrack.ts` separates requestable genres from show cues and exposes lookups. Five unused covers are kept in the manifest but not in the genre playlist. New music can be added later with a new manifest entry and assets.

The 30-second intro is the opening theme; the one-minute theme is Curtain Call. The Holiday track matches Christmas and 90s Hip Hop matches Old School Hip Hop. `Pessure Countdown 30 seconds.mp3` is the original misspelled source name and has a normalized asset filename. All original MP3 audio streams are copied without re-encoding (embedded images and metadata removed). 8 Bit is Opus in an M4A container and was converted to 192 kbps MP3 for compatibility. Original artwork is resized to 640×640 WebP, without cropping or redesigning. No audio duration was edited. The files are user-supplied and original archives remain unchanged. The approximately 33 MB audio library is loaded on demand, not as a single media bundle.

## Validation

From the repository root:

```
npx tsc --module commonjs --target es2022 --moduleResolution node --esModuleInterop --resolveJsonModule --strict --skipLibCheck --outDir .audio-build src/lib/native-soundtrack.ts
node --test tests/v117-soundtrack.test.cjs
```

Ignore/remove the temporary `.audio-build` directory before committing. These tests verify catalog integrity, exact countdown presets and genre-only sequencing. The audio lab is a browser prototype; real playback, full Next.js build and cross-device behavior must be verified in the preview deployment.

## Next development stage

Integrate a persistent, single-owner audio player into actual rooms. Add server-validated player requests (one pending request per player), host skip/clear/disable controls, automatic shuffle without immediate repeats, music transitions and server-clock cue scheduling. Define explicit device ownership and browser unlock/reconnect behavior before deploying to live rooms. Then implement TV and presentation improvements. No account, scoring, question timing, or Final Word mechanics changes in this package.
