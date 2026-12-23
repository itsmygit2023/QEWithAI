# Run scope: one folder per end-to-end execution

Cross-cutting spec (rule R-17). Applies to every agent when the brief names a run.
If it conflicts with `../CLAUDE.md`, `CLAUDE.md` wins.

## When run mode is on
Run mode is on when the orchestrator's brief / `AgentMessage.run` carries a run id such as
`run-02` (the process env var `CLAUDE_RUN_ID` is set to the same value). If no run id is given,
nothing here applies and the project-level paths in your own instructions are used (the legacy
layout, unchanged).

Why: each end-to-end execution keeps its own documents, state and traces, so a finished run stays
readable history and a second run never overwrites the first.

## The one rule
**Every path under `docs/` moves to `docs/runs/<run>/`.** Take the exact path from
`pipeline-state.ps1 paths -Run <run>` (add `-Story <KEY>` in story mode); never build it by hand.
`src/`, `tests/`, `CHANGELOG.md`, `CLAUDE.md`, `instructions/` and `docs/travel-booking-prd.pdf` are
shared and keep their paths.

| What | Legacy path | Run-mode path |
|------|-------------|---------------|
| Step 0-7 documents | `docs/<name>.md` | `docs/runs/<run>/<name>.md` |
| Project state | `docs/pipeline-state.json` | `docs/runs/<run>/pipeline-state.json` |
| Story folder (R-16) | `docs/stories/<KEY>/` | `docs/runs/<run>/stories/<KEY>/` |
| Eval reports | `docs/evals/` | `docs/runs/<run>/evals/` |
| Trace log, budget counters | `docs/traces/` | `docs/runs/<run>/traces/` |
| Pointer to newest run | n/a | `docs/runs/CURRENT` (informational only) |

Story mode (`story-scope.md`) nests inside run mode: the story path map applies under
`docs/runs/<run>/`. Trace IDs become `<run>-<date>` and `<run>-<KEY>-<date>`.

## Rules for agents in run mode
1. **Stay in your run.** Never write another run's folder, and never write the legacy shared docs
   (`docs/requirements.md`, `docs/pipeline-state.json`, `docs/stories/...`) while a run is active.
   The `validate-agent-output.ps1` hook blocks both (`run-scope`).
2. **Explicit opt-in.** A run is selected only by `CLAUDE_RUN_ID` / `-Run`. `docs/runs/CURRENT`
   is never used to pick paths, so creating a new run cannot redirect a session that is already
   working.
3. **Shared code.** `src/` and `tests/` are shared by all runs. Two live runs must not edit the same
   file; give each live run its own git worktree/branch (see Orchestrator duties).
4. **Baseline.** A new run starts empty. To reuse earlier work, read a previous run's approved
   document as a read-only baseline and say so in the artifact; never copy it silently.
5. **Commits** are unchanged (R-11); add the run id to the body when it helps, e.g.
   `docs: add requirements (run-02)`.
6. **Qualify IDs outside the run.** `FR-n`/`NFR-n` are unique inside one run. In PR text and the
   CHANGELOG qualify them: `run-02:FR-3` (and `run-02:QWAC-2:FR-3` for a story).

## Orchestrator duties
- Start a run with `pipeline-state.ps1 new-run` (or `/new-run`); it prints the new id. Tell the
  human which id was created; never reuse a number.
- Pass `run` in every `AgentMessage` and set `CLAUDE_RUN_ID` before dispatching a subagent; pass
  `-Run <id>` to every `pipeline-state.ps1` call.
- Run `pipeline-state.ps1 runs` at session start to show which runs exist; resume a run only when
  the human names it.
- Before starting a second live run on the same working tree, ask the human to confirm that the two
  runs touch different files, or to use a separate git worktree per run.
- Migrating pre-run work into `run-01` is a human-approved, one-off move; do it only when no step is
  `in_progress`.
