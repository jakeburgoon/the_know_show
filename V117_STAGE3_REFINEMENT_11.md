# The Know Show — Stage 3 Refinement 11

Incremental testing-branch update over Refinement 10. Merge into your local repository and deploy to Vercel Preview. No SQL, environment, game-engine, scoring, question bank or landing-page changes.

- Palette: signature navy and Oxford Blue retained; warm cream #F1DFB8 for value tiles, yellow gold #F6CC58 for updated gameplay surfaces. The exact new colors are initial trial values. New corner-weighted tan halftone asset varies dot opacity and size, with a relatively clear center. Existing blue print retained.
- Patua One for category names, major board headings and point values; DM Sans for difficulty, functional turn copy and body text; larger Carattere for theatrical announcements, especially on phones. Outlined headings paint the stroke behind white fill. Font loading uses the existing Google Fonts mechanism.
- Category and point tiles, intro card and large turn capsules use narrow gold rims, crisp directional top/side inset shadows and a small sharp exterior contact shadow. Used tiles retain the blank navy reverse and one-time R10 animation.
- Build the Board: cream header, title and round separated by vertical line, gold turn capsule, selection count preserved; TV draft uses the same hierarchy. Existing turn-based and vote flows retained.
- Full-width board/draft on tablets, laptops and TV; scoreboard and soundtrack side by side below; compact audio layout on short wide screens, existing phone stacking retained. TV draft gains a visible leaderboard; audio stays mounted once.
- Featured setup window and Green Room featured modal use Oxford Blue inside the window and cream introduction panel with navy heading.
- Pre-question panel: larger overlapping round capsule, Patua One outlined title, wider responsive warm-cream points panel, gold divider, navy Carattere footer without side lines.

## Verification
217 engine/transition, 137 UI source-contract, 9 audio tests passed (363 total). Strict game-engine TypeScript check and changed TSX syntax transpile passed. 24 isolated Chromium layout fixtures checked no horizontal overflow across phone, tablet, laptop and TV sizes; boards and draft with two players and audio fixture fit at 1366x768 and 1280x720 TV. Phone board/draft may scroll as before; larger rosters may require vertical scrolling. Fixtures are not the running Next.js app and use fallback fonts. Font host DNS unavailable; full Next build blocked because dependencies including Next are not installed. Actual fonts, large roster layouts, host controls, audio and multiplayer transitions require Vercel/live checks.

R11 rules are grouped at the end of globals.css. For rollback, remove the R11 block and restore ShowRoom.tsx from R10 (or revert this commit). No changes to stored game state.
