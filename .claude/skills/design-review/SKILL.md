---
name: design-review
description: SDLC Step 3 - structured senior-reviewer design review of architecture.md; records findings and decisions in docs/design-review.md and updates the architecture.
disable-model-invocation: true
---

# Step 3: Design Review

Prerequisite: `docs/architecture.md` exists.

1. Delegate to the `design-reviewer` subagent.
2. Walk the user through High/Med findings and get a decision (accept / reject / defer) for each.
3. Confirm `docs/design-review.md` records findings + decisions and that `docs/architecture.md`
   was updated for accepted items.
4. Commit: `docs: add design review and update architecture`.

No production code may be written until this step is complete.

Story mode: if invoked with a Jira story key (e.g. `QWAC-2`), follow `instructions/story-scope.md`:
use the story-scoped paths (`pipeline-state.ps1 paths -Story <KEY>`), pass `-Story <KEY>` to every
state call, and name the story in the commit scope, e.g. `docs(QWAC-2): ...`.

Run mode: if a run is active (`--run run-NN` or `CLAUDE_RUN_ID`), follow `instructions/run-scope.md`:
take every artifact path from `pipeline-state.ps1 paths -Run <id>` (plus `-Story <KEY>` in story mode)
and pass `-Run <id>` to every state call.
