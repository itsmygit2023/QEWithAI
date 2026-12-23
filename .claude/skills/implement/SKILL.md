---
name: implement
description: SDLC Step 5 - implement tasks from impl-plan.md one at a time with human approval of each proposed change.
disable-model-invocation: true
argument-hint: "[task ID, e.g. T3; default next unblocked task]"
---

# Step 5: Implementation

Prerequisite: `docs/impl-plan.md` exists.

1. Pick task `$ARGUMENTS`, or the next unblocked task in dependency order.
2. Delegate to the `implementer` subagent. It must propose changes first; show the proposal
   to the user and wait for approval (human in the loop).
3. Tests (happy path + `Not Found`, missing-field, empty-repo, API-failure) accompany the code
   and must pass.
4. Update the task status in `impl-plan.md`; commit per task: `feat(<component>): <task>`.
5. Repeat until all tasks are done.

Claude features used here: subagents, hooks (secret blocking / scanning), permissions,
plan mode for risky tasks, and CLAUDE.md standards.

Story mode: if invoked with a Jira story key (e.g. `QWAC-2`), follow `instructions/story-scope.md`:
use the story-scoped paths (`pipeline-state.ps1 paths -Story <KEY>`), pass `-Story <KEY>` to every
state call, and name the story in the commit scope, e.g. `docs(QWAC-2): ...`.

Run mode: if a run is active (`--run run-NN` or `CLAUDE_RUN_ID`), follow `instructions/run-scope.md`:
take every artifact path from `pipeline-state.ps1 paths -Run <id>` (plus `-Story <KEY>` in story mode)
and pass `-Run <id>` to every state call.
