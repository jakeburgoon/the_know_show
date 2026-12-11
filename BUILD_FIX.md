# Once Upon a Time build fix

Apply on top of the failed testing commit 6f36bf9. Replace src/components/EditorialTodo.tsx with the file in this archive, preserving its path. Commit and push the testing branch. No SQL or content changes. Do not reapply older patches.

The new DraftBatch classifier returns restoration as well as new, revision and retirement. The To Do counter now derives its key type from that classifier, initializes restoration to zero and displays nonzero restoration counts. Stale-draft handling is unchanged.

Validation: strict TypeScript compile and runtime test of the exact classifier and grouping callback extracted from source with structural fixtures passed for all four actions, stale drafts, zero initialization and category separation. Replacement TSX syntax passed. Full Next.js build not run: project dependencies unavailable in local npm cache. This addresses the reported error, not a guarantee that Vercel will find no other issues.
