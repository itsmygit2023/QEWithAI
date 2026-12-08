---
name: verify
description: SDLC Step 7 - generate and run the verification suite (unit + integration tests) and check the quality of the generated documentation output.
disable-model-invocation: true
---

# Step 7: Verify

1. Delegate to the `verifier` subagent.
2. It must run the full test suite and the tool against: a normal repo, an empty repo, and a
   repo with missing files; then inspect the output docs for accuracy, `Not Found` usage,
   and absence of secrets.
3. Confirm `docs/verification-report.md` contains raw test output and the FR/NFR -> test matrix.
4. Run the pipeline gate: `npm run test:gate` (suite in `tests/`). Pass rate must be above 80% to advance; otherwise return to `/implement`.
5. If anything fails, return to `/implement`; otherwise commit: `docs: add verification report`.
