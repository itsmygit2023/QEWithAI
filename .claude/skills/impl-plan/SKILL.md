---
name: impl-plan
description: SDLC Step 4 - break the approved architecture into a prioritised, dependency-ordered task list in docs/impl-plan.md with blocked tasks identified.
disable-model-invocation: true
---

# Step 4: Implementation Planning

Prerequisite: `docs/architecture.md` and `docs/design-review.md` exist.

1. Delegate to the `impl-planner` subagent.
2. Verify: tasks ordered by dependency, a "Blocked tasks" section exists, every FR/NFR is
   covered by a task.
3. Review the plan with the user and adjust priorities.
4. Commit: `docs: add implementation plan`.

Story mode: if invoked with a Jira story key (e.g. `QWAC-2`), follow `instructions/story-scope.md`:
use the story-scoped paths (`pipeline-state.ps1 paths -Story <KEY>`), pass `-Story <KEY>` to every
state call, and name the story in the commit scope, e.g. `docs(QWAC-2): ...`.

Run mode: if a run is active (`--run run-NN` or `CLAUDE_RUN_ID`), follow `instructions/run-scope.md`:
take every artifact path from `pipeline-state.ps1 paths -Run <id>` (plus `-Story <KEY>` in story mode)
and pass `-Run <id>` to every state call.
