---
name: architecture
description: SDLC Step 2 - propose component diagram, technology choices and data flow from requirements.md and document them in docs/architecture.md.
disable-model-invocation: true
---

# Step 2: Architecture

Prerequisite: `docs/requirements.md` exists and is approved.

1. Delegate to the `architect` subagent.
2. Present the key components, responsibilities, technology choices and data flow to the user;
   ask about any real trade-off decisions.
3. Ensure `docs/architecture.md` includes Mermaid component and data-flow diagrams and the
   FR/NFR traceability table.
4. Commit: `docs: add architecture`.

Story mode: if invoked with a Jira story key (e.g. `QWAC-2`), follow `instructions/story-scope.md`:
use the story-scoped paths (`pipeline-state.ps1 paths -Story <KEY>`), pass `-Story <KEY>` to every
state call, and name the story in the commit scope, e.g. `docs(QWAC-2): ...`.

Run mode: if a run is active (`--run run-NN` or `CLAUDE_RUN_ID`), follow `instructions/run-scope.md`:
take every artifact path from `pipeline-state.ps1 paths -Run <id>` (plus `-Story <KEY>` in story mode)
and pass `-Run <id>` to every state call.
