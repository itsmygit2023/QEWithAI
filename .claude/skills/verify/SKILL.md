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
4. Run the pipeline gate: `node tests/check-pass-rate.mjs` (from repo root). Pass rate must be above 80% to advance; otherwise return to `/implement`.
5. If anything fails, return to `/implement`; otherwise commit: `docs: add verification report`.

Story mode: if invoked with a Jira story key (e.g. `QWAC-2`), follow `instructions/story-scope.md`:
use the story-scoped paths (`pipeline-state.ps1 paths -Story <KEY>`), pass `-Story <KEY>` to every
state call, and name the story in the commit scope, e.g. `docs(QWAC-2): ...`.

Run mode: if a run is active (`--run run-NN` or `CLAUDE_RUN_ID`), follow `instructions/run-scope.md`:
take every artifact path from `pipeline-state.ps1 paths -Run <id>` (plus `-Story <KEY>` in story mode)
and pass `-Run <id>` to every state call.
