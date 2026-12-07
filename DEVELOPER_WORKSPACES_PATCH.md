# Developer dashboard workspace patch

Apply after Content Library Bundle 2 and its Workspace Layout Patch, in the testing branch. No SQL, environment variable, data or gameplay changes are required.

Copy the included files into their corresponding repository paths, commit, push and verify the Vercel preview. The patch widens all authenticated developer tools (login remains compact), integrates Soundtrack Lab as a dashboard tab, and keeps the old /music-test route as a standalone compatibility entry using the same component. Navigating away from the soundtrack tab stops its preview audio. Live room audio is not changed.

Feedback: filter and select a report in the left panel; read and resolve it in the right panel. Pagination, CSV export and Open in Question Lab remain available. Variable Lab: select or create a variable on the left; edit settings and values on the right; Save all variable changes remains global. Statistics: summary across the top, views and applicable filters on the left, results on the right. Soundtrack: playback and countdown controls left, library and cues right. Category and Question Lab retain the previous layouts. Narrow screens stack panels.

Validation: 137 existing UI source-contract tests, 9 existing audio tests, and 4 new workspace source-contract tests passed. TSX syntax was checked using TypeScript transpilation; no full Next.js build or connected browser workflow verified. Static representative HTML fixtures rendered, but automated Chromium check did not complete in this environment. Verify on laptop and phone, including feedback navigation, variable save/discard guard, statistics filtering/export, soundtrack play/cue/resume and stopping audio on switching tabs or signing out. Verify standalone /music-test still works.

Run the added tests with `node --test tests/developer-workspaces.test.cjs`.
