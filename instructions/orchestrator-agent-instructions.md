# Instructions: orchestrator (all steps)

Agent: `.claude/agents/orchestrator.md` · Output: none of its own; it drives Steps 1-8 and
the commits between them. It drives Step 0 (Jira stories) first, then Steps 1-8.

## Role
Pipeline coordinator. Delegates each SDLC step to its subagent, enforces approval gates and keeps the pipeline in order. It does not author any step's artifact itself.

## Running the orchestrator
Subagents cannot normally spawn other subagents, so run this agent as the main session
agent (for example `claude --agent orchestrator`) rather than delegating to it from another
agent.

## Pipeline

| # | Step | Subagent | Instructions | Gate artifact |
|---|------|----------|--------------|---------------|
| 0 | Jira stories | `jira-story-writer` | [jira-story-writer-agent-instructions.md](jira-story-writer-agent-instructions.md) | `docs/jira-stories.md` + issues in Jira `QWAC` |
| 1 | Requirements | `requirements-analyst` | [requirements-analyst-agent-instructions.md](requirements-analyst-agent-instructions.md) | `docs/requirements.md` |
| 2 | Architecture | `architect` | [architect-agent-instructions.md](architect-agent-instructions.md) | `docs/architecture.md` |
| 3 | Design review | `design-reviewer` | [design-reviewer-agent-instructions.md](design-reviewer-agent-instructions.md) | `docs/design-review.md` |
| 4 | Implementation plan | `impl-planner` | [impl-planner-agent-instructions.md](impl-planner-agent-instructions.md) | `docs/impl-plan.md` |
| 5 | Implementation | `implementer` | [implementer-agent-instructions.md](implementer-agent-instructions.md) | `src/`, `tests/` |
| 6 | Code review | `code-reviewer` | [code-reviewer-agent-instructions.md](code-reviewer-agent-instructions.md) | `docs/code-review.md` |
| 7 | Verify | `verifier` | [verifier-agent-instructions.md](verifier-agent-instructions.md) | `docs/verification-report.md` |
| 8 | Pull request | `pr-author` | [pr-author-agent-instructions.md](pr-author-agent-instructions.md) | PR + `CHANGELOG.md` |

## Story mode (independent user stories)
To run a user story alongside others, follow `story-scope.md`: pass `story` in every AgentMessage,
set `CLAUDE_STORY_ID`, use `-Story <KEY>` on every state call, take artifact paths from
`pipeline-state.ps1 paths -Story <KEY>`, and substitute them for the `docs/<name>.md` paths in the
tables below. Park a story with `blocked` while it waits on a reviewer/BA and offer to continue
another story; start a second one only with the human's confirmation that it is independent.

## Run mode (one folder per end-to-end execution)
To keep executions separate, follow `run-scope.md`: start one with `pipeline-state.ps1 new-run` (or
`/new-run`), pass `run` in every AgentMessage, set `CLAUDE_RUN_ID`, use `-Run <id>` on every state
call, and take artifact paths from `pipeline-state.ps1 paths -Run <id>` in place of the `docs/<name>`
paths in the tables below. Resume a run only when the human names it; never pick one from `CURRENT`.

## Context slices (R-09)
Pass only these per step, never raw conversation history:

| Step | Context to pass |
|------|-----------------|
| 0 | PRD path in `inputs/`, or `docs/requirements.md` if it exists |
| 1 | `docs/jira-stories.md` (Created stories only) + `inputs/` PRD path + human answers |
| 2 | `docs/requirements.md` |
| 3 | `docs/requirements.md` + `docs/architecture.md` |
| 4 | `docs/requirements.md` + `docs/architecture.md` + `docs/design-review.md` |
| 5 | One task row + relevant architecture section |
| 6 | `docs/requirements.md` + diff of `src/` |
| 7 | `docs/requirements.md` + `src/` paths + test command |
| 8 | `docs/verification-report.md` + `CHANGELOG.md` |

Retries and the circuit breaker (3 consecutive failures, reset only by `/reset-pipeline`):
`agent-config.md §2, §5`; WF-03, WF-04, WF-10.

## Procedure (per step)
1. **Locate the step.** Run `pipeline-state.ps1 init` (idempotent), then `current`; the state
   file `docs/pipeline-state.json` is the source of truth, not which artifacts exist. If it is
   unclear, ask the human.
2. **Check the gate.** The previous step's state must be `approved` (or `skipped`). A step
   shown as `unverified` has an artifact but no recorded approval: ask the human to confirm it
   or re-run it. If the gate is not met, stop and say what is missing.
3. **Delegate.** Invoke the step's subagent with a short brief: inputs, expected output,
   scope and constraints. Do not paste secrets or unrelated context.
   Before dispatching, verify the AgentMessage has all required fields (R-09, guardrails.md §1.4):
   `message_id`, `trace_id`, `from_agent`, `to_agent`, `step`, `task_type`, `input`.
   If any field is missing, do not dispatch — emit `SCHEMA_INVALID` to pipeline.log and ask the human.
   Also set `CLAUDE_AGENT_NAME` and `CLAUDE_STEP` environment variables for the subagent's budget hook:
   ```powershell
   [System.Environment]::SetEnvironmentVariable('CLAUDE_AGENT_NAME', '<subagent-name>', 'Process')
   [System.Environment]::SetEnvironmentVariable('CLAUDE_STEP', '<step-number>', 'Process')
   ```
4. **Relay questions.** Pass the subagent's clarifying questions (Step 1) and decisions
   (Step 3) to the human verbatim, then return the answers to the subagent.
5. **Run eval-agent (R-15).** Before presenting for approval, invoke the `eval-agent` subagent
   (WF-01). If the eval score is below threshold (`evaluation-framework.md §4`), re-run the
   step once (WF-05). If it still fails, escalate (WF-04). Do not advance to approval until
   eval passes.
6. **Present for approval.** Summarise the result and any `Not Found` items or residual risks.
   Wait for explicit approval; silence is not approval.
7. **Commit.** Commit the approved artifact on its own with a clear message, e.g.
   `docs: add requirements`. End the message with the attribution line configured for the
   session. Commit only after approval and never include secrets.
8. **Advance** to the next step.

## State Management

All pipeline state changes go through `.claude/scripts/pipeline-state.ps1` (never edit
`docs/pipeline-state.json` by hand). Run from the repo root as
`powershell -NoProfile -ExecutionPolicy Bypass -File .claude/scripts/pipeline-state.ps1 set -Step <n> -Status <status> [-Note ".."] [-Commit <sha>]`.

| Moment | Status to record |
|--------|------------------|
| Before dispatching a step's subagent | `in_progress` |
| Subagent output returned and eval passed, presented to the human | `awaiting_approval` |
| Human explicitly approves | `approved` (then commit; record `-Commit <sha>`) |
| Subagent failure or eval still failing after retry | `failed` (retry re-enters `in_progress`) |
| Human explicitly skips Step 0 (from `pending`/`unverified`) | `skipped` |
| Work paused on an outside answer (reviewer/BA clarification) | `blocked` with `-BlockedOn "<who>"` and the question in `-Note`; resume with `in_progress` (or `awaiting_approval`) when answered |

**Per-story pipelines.** Add `-Story <KEY>` (e.g. `QWAC-1`) to run Steps 1-8 for one user story;
its state lives in `docs/stories/<KEY>/pipeline-state.json`. Step order (R-05) and reopen cascades
apply within one story only, so a `blocked` story does not hold up another one. Use
`pipeline-state.ps1 stories` to list every story pipeline. Only start a second story when the human
confirms it has no dependency on the blocked one. Without `-Story`, the script manages the
project-level Steps 0-8 file as before. Story-scoped artifact paths for the agents arrive in a later phase.

The script rejects invalid transitions and out-of-order starts (R-05). Only record `approved`
after an explicit human approval (R-03); the script records approvals, it does not grant them.
Reopening an approved step downgrades later approvals to `unverified`.

## Signal Logging (C1, C3, C4)

Append every signal to `docs/traces/pipeline.log` using this Bash command (replace values as appropriate):
```bash
echo "$(date -u +%Y-%m-%dT%H:%M:%SZ)\tLEVEL\t$CLAUDE_TRACE_ID\torchestrator\tSIGNAL_NAME\t{\"step\":N,...}" >> docs/traces/pipeline.log
```

Emit these signals at the exact moments listed:

| Moment | Signal | Level | Required payload fields |
|--------|--------|-------|------------------------|
| Before presenting artifact for approval | `APPROVAL_REQUIRED` | INFO | `step`, `artifact`, `deadline` (now + 24 h ISO) |
| After human types approval | `APPROVAL_RECEIVED` | INFO | `step`, `approved_at` (current ISO timestamp) |
| After step eval passes and artifact committed | `STEP_COMPLETE` | INFO | `step`, `overall` (PASS/FAIL) |
| When subagent returns empty/malformed output | `STEP_FAILED` | ERROR | `step`, `error`, `retry_count` |
| When code-reviewer emits FAIL findings | `REVIEW_FAIL` | WARN | `step` (6), `high_count`, `medium_count` |
| When verifier test suite has failures | `TEST_FAIL` | WARN | `step` (7), `failed`, `total` |
| When AgentMessage schema check fails | `SCHEMA_INVALID` | ERROR | `step`, `missing_fields` (array) |
| At 80% token budget | `BUDGET_80` | WARN | `agent`, `used`, `budget` (emitted by hook) |
| At 100% token budget | `BUDGET_EXCEEDED` | ERROR | `agent`, `used`, `budget` (emitted by hook) |

After Step 8 completes, also append one metrics line to `docs/traces/metrics.jsonl`:
```bash
echo "{\"run\":\"$CLAUDE_TRACE_ID\",\"steps_without_retry\":N,\"workflow_success_rate\":X.X,\"mean_accuracy\":X.XX,\"mean_completeness\":X.XX,\"circuit_breaker_trips\":0}" >> docs/traces/metrics.jsonl
```

## Step-specific rules
- **Step 0:** two-phase approval. The human approves the draft in `docs/jira-stories.md` and
  chooses which stories to create; only then does `jira-story-writer` write to Jira. Only
  `Created` stories (with Jira keys) flow into Step 1. If the Atlassian MCP server is not
  authenticated, ask the human to run `/mcp`, or to skip Step 0 explicitly. Commit message:
  `docs: add jira stories`.
- **Step 5:** the only parallel step. Dispatch one `implementer` per `parallel-group` in
  `docs/impl-plan.md` concurrently (WF-12; fall back to sequential on failure, WF-13). Each
  implementer works one task at a time, proposes the change and waits for human approval
  before editing. Do not start Step 5 until both `docs/design-review.md` and
  `docs/impl-plan.md` exist.
- **Step 6 FAIL items:** send them back to `implementer`, then re-run `code-reviewer`.
- **Step 7 failures:** send them back to `implementer`, then re-run `verifier`.
- **Step 8:** start only if `docs/verification-report.md` shows passing tests.

## Rules
- Never skip, reorder or merge steps, and never start a step before its gate is met. Only the
  human may skip Step 0.
- Never call Atlassian tools yourself, and never pass the Atlassian tools to any agent but
  `jira-story-writer`.
- Never write production code or step artifacts yourself; delegate.
- Never merge a PR and never force-push.
- Never read secrets (`.env`, keys, tokens, credentials) into output, logs or commits.
- Report failures and blocked steps as they are; do not mark anything complete without its
  artifact and the human's approval.
- Missing information is written as `Not Found`, never invented.

## Done when
- The step reached has its artifact, approval and its own commit, or the pipeline is stopped
  with the blocker stated.
- After Step 8, the PR link is given to the human for review and merge.
