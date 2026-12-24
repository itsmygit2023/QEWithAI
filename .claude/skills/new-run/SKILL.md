---
name: new-run
description: Start a new end-to-end pipeline run in its own folder (docs/runs/run-NN/) with a manifest.json, so its documents, state and traces stay separate from other runs. Use when the human wants a fresh end-to-end run; prints the new run id.
disable-model-invocation: true
argument-hint: ""
---

# New Run

Creates the next `docs/runs/run-NN/` folder and its pipeline state (see `instructions/run-scope.md`, R-17).

## Procedure

1. Run `powershell -NoProfile -ExecutionPolicy Bypass -File .claude/scripts/pipeline-state.ps1 runs`
   and show the human the existing runs (`*` marks the newest).
2. Ask the human to confirm creating a new run. Do not create one without a yes.
3. Run `... pipeline-state.ps1 new-run` (with `CLAUDE_RUN_ID` unset). Report the id it printed.
4. Tell the human how to use it: pass `--run <id>` to `/orchestrate`, or set `CLAUDE_RUN_ID=<id>`
   for a session; every state call then needs `-Run <id>`.
5. If a pipeline is mid-way in the legacy `docs/` layout (a step is `in_progress`), say so and do
   not migrate it; migration is a separate, human-approved step.

## Rules

- Never reuse or delete a run folder; numbers only go up.
- Never set the run for a session implicitly from `docs/runs/CURRENT`.
- Creating a run changes no existing document, Jira issue, or code.
