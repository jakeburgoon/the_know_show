# The Know Show v1.16.1 — Green Room refinements

Apply over v1.16.0 **including its deployment fix**. Finish active shows first. Upload the extracted files to `main` with the paths intact and verify Vercel. No SQL or environment changes. The question bank and revision synchronization safeguard are unchanged.

- Recall-first shows: compact host roster with optional individual age range, no answer-format banner, recommendations, slider, or individual choice-format override. See Choices is free for everyone. Extra-time accommodations are retained. Previously customized recall lobby seats reset to recall-first when starting. Existing in-progress snapshots and legacy answer styles retain their compatibility paths.
- Guest entry: name-only for recall-first games, with team-specific name and welcome text. Guest browser-history enrollment is disabled at the join API as well as removed from the UI. Existing host history and historical database records remain intact.
- Team Mode: one device and shared score per team, optional collaboration as teammates see fit. The existing between-team turn and steal mechanic is unchanged. A sixth rules card appears in team mode on personal and shared displays.
- Standard Time: 20 seconds regular / 45 seconds Final Word. Extended Time: 30 / 60. Shared controls in host setup and Green Room. Recall rooms reject mismatched time pairs; a previously configured recall lobby with unsupported times uses Standard Time at start. Extra-time accommodations remain separate. Developer Playtest allows the two supported durations for each question type.
- The two supplied Final Word audio files remain reserved for the later native audio release; no playback changes.

Validation: 168 engine tests, 97 UI source tests, strict game TypeScript check and parse validation of 60 TS/TSX files passed. Full Next.js build, live browser layouts, and multiplayer device testing must still be verified on Vercel. Node type declarations were supplied from the local toolchain for the engine check. No test-only dependency files included.
