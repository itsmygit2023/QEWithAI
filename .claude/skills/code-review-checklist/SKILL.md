---
name: code-review-checklist
description: SDLC Step 6 - structured self code review of the implementation (correctness, security, error handling, tests, clarity, DRY, dependency safety) before the PR.
disable-model-invocation: true
---

# Step 6: Review

1. Delegate to the `code-reviewer` subagent to produce `docs/code-review.md`.
   **WF-15 (Review Fan-Out):** When running via `/orchestrate`, the orchestrator dispatches
   three scoped `code-reviewer` instances in parallel (scope = `security`, `tests`, `clarity-dry`).
   When running this skill directly, the reviewer covers all areas in one pass.
2. Present each FAIL with its proposed fix.
3. Apply fixes (via `/implement` or directly) after user approval, then re-run the review.
   **WF-14 (Fix Loop):** Maximum **2 rounds** of fix + re-review. If High findings remain
   after 2 rounds, escalate to the human (WF-04) rather than continuing to loop.
4. Advance to Step 7 only when no High findings remain.
5. Commit: `docs: add code review` plus any fix commits.

Checklist areas: Correctness, Security, Error Handling, Test Coverage, Code Clarity,
DRY Principle, Dependency Safety.

Story mode: if invoked with a Jira story key (e.g. `QWAC-2`), follow `instructions/story-scope.md`:
use the story-scoped paths (`pipeline-state.ps1 paths -Story <KEY>`), pass `-Story <KEY>` to every
state call, and name the story in the commit scope, e.g. `docs(QWAC-2): ...`.

Run mode: if a run is active (`--run run-NN` or `CLAUDE_RUN_ID`), follow `instructions/run-scope.md`:
take every artifact path from `pipeline-state.ps1 paths -Run <id>` (plus `-Story <KEY>` in story mode)
and pass `-Run <id>` to every state call.
