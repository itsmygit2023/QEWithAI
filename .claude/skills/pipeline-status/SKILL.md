---
name: pipeline-status
description: Show the SDLC pipeline state (per-step status, retries, approvals, next step) from the run's pipeline-state.json (docs/runs/<run>/ or legacy docs/). Read-only. Use when starting a session, resuming, or asked where the pipeline stands.
argument-hint: ""
---

# Pipeline Status

Read-only view of the pipeline state kept by `.claude/scripts/pipeline-state.ps1`.

## Procedure

1. Run `powershell -NoProfile -ExecutionPolicy Bypass -File .claude/scripts/pipeline-state.ps1 show`.
2. If it reports no state file, tell the human and suggest `/orchestrate` (its pre-flight runs `init`).
   Do not create the file yourself.
3. Run `... pipeline-state.ps1 stories`. For each story listed, also run `show -Story <KEY>`.
   Then run `... pipeline-state.ps1 runs`; for each run listed, run `show -Run <id>` and
   `stories -Run <id>` (and `show -Run <id> -Story <KEY>` for each story). `*` marks the newest run;
   it is not the active one unless `CLAUDE_RUN_ID` says so.
4. Print the tables. Then add one line per step that needs attention:
   - `unverified`: an artifact exists but no approval was recorded; the human must confirm or re-run it.
   - `awaiting_approval`: the human owes a decision.
   - `blocked`: who it is blocked on, since when, and the question from the note.
   - `failed`: show `retry_count` and the note.
5. Cross-check the log: if `docs/traces/pipeline.log` has an unresolved `CIRCUIT_OPEN`, say so
   and point to `/reset-pipeline`.

## Rules

- Never run `set`; recording state changes belongs to the orchestrator (after human approval).
- Never change artifacts, the log, or Jira.
