# The Know Show — v1.17.0 Stage 3 Refinement 10

Testing-only incremental update over Refinement 9. Finish active shows first; merge this archive into the testing repository, commit, push, and check the Vercel Preview deployment. No Supabase SQL, environment changes, question-bank or scoring changes are included. The home/landing screen overhaul is intentionally deferred.

## Visual changes

- Washed Oxford Blue (#B4C6D3) on the board and draft backgrounds, including the surrounding visible page area, with reusable variegated halftone SVGs. The dots vary gradually in size and opacity on a repeating seamless field. The question-introduction card, Build the Board header, It's Your Show explanation, and Final Word assistance panel use the new Oxford panel style. Original card layouts, art, logos, sidebar, and curtain assets are retained.
- Cream question-value tiles have subtle tan halftone dots and a gold divider between difficulty and point value. Difficulty and values remain in DM Sans. Completed tiles show a blank navy reverse with a gold edge, no check or score text.
- On an observed return from the question/results phase to the same round's board, the just-completed tile turns over in 650 ms following a 100 ms lead-in. It remains disabled during the animation. A client-local set prevents replay during review or refresh; a freshly loaded board shows completed tiles face-down. There is no delay imposed on other players' selections. Reduced-motion users see the final state immediately.
- The category-only pre-question screen is shared across phone/laptop and TV. A navy round capsule straddles the thick navy outer border; the category is large outlined white text, the cream point card uses navy text and a gold outline/divider, and the larger navy Carattere announcement has no accent lines inside the panel.
- The board's gold turn strip combines outlined white round text with navy Carattere chooser text. Large outline headings use paint-order stroke fill with a small amount of letter spacing. Body copy, controls and category descriptions remain DM Sans.
- Carattere replaces Lobster for free-floating stage announcements, with a thin white line on either side. The answer heading is now “The answer is” without an ellipsis; the regular reveal panel is cream with navy answer text and the existing gold bevel. The curtain and existing Let's Play instructional cards remain unchanged.
- The now-playing artwork trigger has zero inner padding, square image sizing and a thin gold frame. Queue art and the enlarged artwork dialog remain intact.
- Double Take and See Choices have gold availability/cost text, on its own line on phones and inline on wider screens. See Choices uses “Tap to reveal.” Paid modes continue showing actual prices.

## Reversibility

The experimental rules are grouped at the end of `src/app/globals.css` under Refinement 10. `--ks-oxford`, `--ks-oxford-print`, `--ks-cream-print`, and `--ks-script` are shared tokens. Setting either print variable to `none` removes that texture while retaining the layout. Each screen can be restored individually using its scoped selector or the R9 baseline; no database migration or game-state change is required. The two new SVGs contain no remote dependencies. Carattere uses the existing Google Fonts delivery mechanism, replacing Lobster.

## Validation

- 217 engine/transition tests, 130 UI source-contract tests, 9 audio tests: 356 total passed.
- Strict game-engine TypeScript check passed; all five changed TSX modules transpile without syntax diagnostics.
- Chromium isolated HTML/CSS fixtures using the actual stylesheet and existing local assets passed 16 layout checks (board, pre-question intro, draft, reveal at 320, 390, 1366, 1920 pixels); no horizontal overflow, verified used tile/background colors, art padding, centered round capsule and answer text color. The browser fixtures use font fallbacks; they are not the live Next.js application.
- Full Next.js build, remote Carattere/DM Sans loading, actual devices, animation synchronization, host interactions and final assistance layout still need Vercel Preview/playtest verification. The package registry was unreachable in this environment. No claim of end-to-end validation is made.

## Playtest checklist

1. Check the full-page blue print on phones and laptops; assess texture intensity, text legibility, and whether the new background feels better than cream.
2. Select a regular question, complete it and watch the tile turn over once on each device on returning to the board. Refresh and reconnect: existing completed tiles should be blank, not replay. Test a review and a new round as well.
3. Verify the pre-question card with a long category name and a Round 2 hard question (1,000 points). The actual timed question screen is unchanged.
4. Check artwork fills the now-playing frame, and opening the larger image still works.
5. Inspect stage announcements, the cream answer reveal and the final assistance panel. Confirm narrow-screen button labels and that paid-mode cost wording remains accurate.
