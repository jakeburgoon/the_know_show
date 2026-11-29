# v1.15.0 Preview — Recently Revised Question Lab
Install after the targeted playtest update. Replace files in their existing paths on v1.15.0-testing. No database migration or environment variable changes.

In Developer Dashboard > Question Lab, select Recently Revised (count). It clears existing filters, lists all published revised/new questions once, latest revision first, with dates where available. Use the existing search, category, difficulty and status filters to narrow results. All Questions returns to the full bank. Click a question to use the same preview, editor and playtest as before. Drafts remain separate. Publishing automatically reloads the list. Disabled and Final Word questions are included; normal playtest eligibility still applies.

Read-only metadata comes from the existing authenticated published library export. No gameplay history is written. This patch does not merge production changes or alter the question bank.

Validation: 10 targeted Question Lab/library source tests, strict TypeScript compilation of the new helper, TS/TSX syntax checks and functional helper checks against the supplied five-revision export plus repeated revision/Final Word/disabled cases. Full Next build and browser/Supabase verification pending.
