# Gameplay & Editorial Simplification — build hotfix

Applies to the update installed in testing commit 2f1d628.

Replace `src/app/api/developer/questions/route.ts` with the included file. Commit and push the testing branch. No SQL migration, data reimport, or other file changes are needed. Keep the already-installed simplification update.

Cause: Question Lab's display mapping overwrites the Final Word `difficulty` field with the UI label `final`. That mapped record is not a valid `LibraryRecord` and cannot be passed to `forQuestion`. This hotfix evaluates eligibility on the original regular or Final Word record before constructing the display entry; the display label and JSON response shape are retained. Eligibility/scoring logic is unchanged.

Validation: strict TypeScript check of the corrected mapping against the actual library record and eligibility types, followed by a runtime check across 1,208 checked-in regular and Final Word entries. Full Next.js build not run: framework dependencies are not installed in this environment and npm registry DNS failed. Vercel will perform the full check on deployment.
