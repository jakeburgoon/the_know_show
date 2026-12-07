# Category Blueprint: reveal coverage on selection

Apply after Content Library Bundle 3. Copy `src/components/CategoryBlueprint.tsx` into the same path in the testing repository. Commit and push normally. No SQL, dependency, gameplay or content changes.

Changing the coverage variable now scrolls the selector and the beginning of the new coverage matrix into view when the first data row is outside the viewport. If the row is already visible, the page does not move. Clearing the selection, opening a category, typing targets or saving does not request a scroll. Reduced-motion preferences use immediate scrolling. The selector retains focus.

Checks: TypeScript TSX transpilation and five isolated checks of the actual scroll-decision effect passed. Full Vercel build and connected browser behavior are not verified here.

Live check: open a category blueprint on your laptop, choose Thinking Skill with the table below the fold, and check that the page brings the matrix into view while retaining the selector. Switch dimensions again, edit targets, save, and verify no unexpected jump. Repeat with reduced motion enabled if desired.
