---
name: orchestrate
description: Run the full SDLC pipeline (Step 0 Jira stories + Steps 1-8) with orchestration routing — sequential steps, parallel implementation tasks, eval gates, approval gates, retries, and circuit breaker. Resumes from the current step automatically.
disable-model-invocation: true
argument-hint: "[--story <QWAC-n>] [--from <step-number>] [--trace-id <id>]"
---

# Full Pipeline Orchestration

This skill drives the complete SDLC pipeline (Step 0 Jira stories, then Steps 1-8) for the **Travel Booking Platform**
(reference: `docs/travel-booking-prd.pdf`). It wraps the `orchestrator` subagent and adds
routing, evaluation gates, and observability initialisation.

## Pre-flight (run once before delegating)

1. **Determine current step:** Run `.claude/scripts/pipeline-state.ps1 init` (creates
   `docs/pipeline-state.json` on first run; existing artifacts start as `unverified`), then
   `current`. Steps `unverified` need human confirmation before the pipeline advances.
   If `--from <n>` is given, start from step n instead (earlier steps must still be approved).
2. **Generate trace ID:** `run-travel-booking-<YYYYMMDD>[-<seq>]`. Set as `$TRACE_ID`.
   Export to the process environment via PowerShell (required for hooks to function):
   ```powershell
   [System.Environment]::SetEnvironmentVariable('CLAUDE_TRACE_ID',  $TRACE_ID,       'Process')
   [System.Environment]::SetEnvironmentVariable('CLAUDE_AGENT_NAME','orchestrator',  'Process')
   [System.Environment]::SetEnvironmentVariable('CLAUDE_STEP',      '0',             'Process')
   ```
   Update `CLAUDE_STEP` and `CLAUDE_AGENT_NAME` before dispatching each subagent (see routing table).
   Budget state files from previous runs with the same trace ID are cleaned up: `Remove-Item docs/traces/budget-$TRACE_ID-*.txt -ErrorAction SilentlyContinue`.
3. **Verify no open circuit breaker:** Check `docs/traces/pipeline.log` for a recent
   `CIRCUIT_OPEN` event without a later `CIRCUIT_HALF_OPEN` or `CIRCUIT_CLOSED`. If found,
   halt and ask the human to run `/reset-pipeline`. If the latest state is
   `CIRCUIT_HALF_OPEN`, run exactly one probe step; on success append `CIRCUIT_CLOSED`,
   on failure the circuit stays open.
4. **Check Jira access (Step 0 only):** if Step 0 will run, confirm the Atlassian MCP server is
   connected (`/mcp`). If not, ask the human to authenticate, or to skip Step 0 explicitly.
5. **Read signals backlog:** Scan `docs/traces/pipeline.log` for unhandled SIGNAL lines
   from the previous session. Surface any pending `EVAL_BELOW_THRESHOLD` or `STEP_FAILED`
   before proceeding.

## Run mode (`--run run-NN`, or `--new-run`)

Keeps each end-to-end execution in its own folder `docs/runs/run-NN/`. Follow `instructions/run-scope.md`:

1. `--new-run`: confirm with the human, then run `pipeline-state.ps1 new-run` (or `/new-run`) and use the id it prints.
   `--run run-NN`: resume that run; never pick a run from `docs/runs/CURRENT`.
2. Use `-Run run-NN` on every `pipeline-state.ps1` call and export `CLAUDE_RUN_ID` (hooks enforce
   the run folder with it):
   ```powershell
   [System.Environment]::SetEnvironmentVariable('CLAUDE_RUN_ID', 'run-NN', 'Process')
   ```
3. Replace the gate/context/log paths below (`docs/...`) with the output of `pipeline-state.ps1 paths -Run run-NN`
   (and `docs/runs/run-NN/traces/pipeline.log` for the log). Combine with `--story` freely: stories nest in the run.
4. Run `pipeline-state.ps1 runs` first; if another run is in flight on this working tree, confirm the two touch
   different files before starting.

## Story mode (`--story QWAC-n`)

Runs Steps 1-8 for one user story so independent stories can progress while another is `blocked`
on a reviewer/BA. Follow `instructions/story-scope.md`:

1. Use `-Story QWAC-n` on every `pipeline-state.ps1` call (`init` creates
   `docs/stories/QWAC-n/pipeline-state.json`; trace ID `run-QWAC-n-<YYYYMMDD>`).
2. Also export `CLAUDE_STORY_ID` (hooks enforce story isolation with it):
   ```powershell
   [System.Environment]::SetEnvironmentVariable('CLAUDE_STORY_ID', 'QWAC-n', 'Process')
   ```
3. Replace the gate/context paths below with the output of `pipeline-state.ps1 paths -Story QWAC-n`.
4. Run `pipeline-state.ps1 stories` first; if another story is `blocked` or in flight, confirm with the
   human that this one is independent before starting.
5. When a step waits on an outside answer, record `set -Status blocked -BlockedOn "<who>" -Note "<question>"`,
   say so, and offer to continue another story.

## Routing Table

| Step | Execution | Subagent | Gate artifact | Eval required |
|------|-----------|----------|---------------|--------------|
| 0 | Sequential | `jira-story-writer` | `docs/jira-stories.md` + Jira issues in `QWAC` | Yes (WF-01) |
| 1 | Sequential | `requirements-analyst` | `docs/requirements.md` | Yes (WF-01) |
| 2 | Sequential | `architect` | `docs/architecture.md` | Yes |
| 3 | Sequential | `design-reviewer` | `docs/design-review.md` | Yes |
| 4 | Sequential | `impl-planner` | `docs/impl-plan.md` | Yes |
| 5 | **Parallel (groups)** | `implementer` × N | `src/`, `tests/` | Yes (per group) |
| 6 | Sequential | `code-reviewer` | `docs/code-review.md` | Yes |
| 7 | Sequential | `verifier` | `docs/verification-report.md` | Yes |
| 8 | Sequential | `pr-author` | PR + `CHANGELOG.md` | Yes |

## Per-Step Procedure

For **each sequential step** (0–4, 6–8). Step 0 has a two-phase approval: the draft is approved
before any Jira write, then the created keys are shown. Step 0 is skippable only by explicit
human choice.

```
1. Confirm gate: previous artifact exists and has human approval.
2. Build AgentMessage (see instructions/schemas/agent-message.schema.json):
   - Set message_id, trace_id, from: "orchestrator", to: <subagent>
   - Set input.artifact_paths to only the files the agent needs
   - Set meta.context_budget_tokens (from instructions/agent-config.md §1)
   - Set meta.timeout_ms (from instructions/agent-config.md §3)
3. Dispatch subagent → wait for output.
4. On STEP_COMPLETE → emit STEP_COMPLETE signal → dispatch eval-agent (WF-01).
5. On STEP_FAILED  → check retry_count → WF-03 or WF-04.
6. After eval passes → present summary to human (WF-07).
7. On approval → commit (WF-11) → advance.
```

For **Step 5 (parallel)**:

```
1. Read docs/impl-plan.md; identify tasks with parallel-group labels.
2. Build a dependency graph; identify independent groups.
3. Dispatch one implementer per group concurrently (see workflows.md WF-12).
4. Wait for PARALLEL_GROUP_DONE from every group.
5. On PARALLEL_GROUP_FAILED → WF-13 (sequential fallback for failed group).
6. After all groups done → run eval-agent on all src/+tests/ output.
7. Present summary → human approval → commit.
```

## Signal Handling (read before each step)

Before dispatching a step, check `docs/traces/pipeline.log` for:
- `CIRCUIT_OPEN` (not followed by `CIRCUIT_HALF_OPEN`/`CIRCUIT_CLOSED`) → halt; ask human to `/reset-pipeline`
- `EVAL_BELOW_THRESHOLD` for the current step → trigger WF-05
- `SECRET_DETECTED` without `SECRET_REDACTED` → trigger WF-06
- `APPROVAL_REQUIRED` past deadline → trigger WF-09

## Context Passing Rules

The orchestrator passes **only** what each agent needs (R-09):

| Step | Input slice |
|------|------------|
| 0 | PRD path in `inputs/` (or `docs/requirements.md` if it exists) |
| 1 | `docs/jira-stories.md` (Created stories) + PRD path in `inputs/` + user answers |
| 2 | `docs/requirements.md` |
| 3 | `docs/requirements.md` + `docs/architecture.md` |
| 4 | `docs/requirements.md` + `docs/architecture.md` + `docs/design-review.md` |
| 5 | One task row from `docs/impl-plan.md` + relevant architecture section |
| 6 | `docs/requirements.md` + git diff of `src/` |
| 7 | `docs/requirements.md` + `src/` paths + test runner command |
| 8 | `docs/verification-report.md` + `CHANGELOG.md` |

**Never pass** raw conversation history, unrelated files, or other agents' internal outputs.

## Done when

The pipeline exits when:
- Step 8 is complete and the PR URL has been given to the human, OR
- A circuit breaker opens and the human has been notified, OR
- The human types a stop command.

Always end by printing the pipeline progress summary (same format as `check-step-artifacts.ps1`).
