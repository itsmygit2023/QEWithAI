# Observability: Tracing, Logging & Metrics

Defines the tracing and logging contract for all agents, hooks, and tools in the pipeline.
Every event is written to `docs/traces/pipeline.log` as a structured log line.

Reference domain: **Travel Booking Platform** (see `docs/travel-booking-prd.pdf`).

---

## 1. Log Levels

| Level | When to use |
|-------|-------------|
| DEBUG | Low-level tool call details (file read, grep query) |
| INFO | Normal pipeline events (step started, artifact written, approval received) |
| WARN | Recoverable issues (retry, truncated context, eval score near threshold) |
| ERROR | Failures requiring attention (step failed, secret detected, circuit open, timeout) |

---

## 2. Log Line Format

Every log line is a single tab-separated record:

```
<ISO-8601 timestamp>\t<LEVEL>\t<trace_id>\t<agent>\t<event_type>\t<detail JSON>
```

Example:
```
2026-12-04T09:15:00Z	INFO	run-travel-20261204	requirements-analyst	TOOL_CALL	{"tool":"Write","path":"docs/requirements.md","tokens_written":1240}
2026-12-04T09:15:01Z	INFO	run-travel-20261204	requirements-analyst	STEP_COMPLETE	{"step":1,"artifact":"docs/requirements.md","latency_ms":47000}
2026-12-04T09:15:02Z	INFO	run-travel-20261204	orchestrator	EVAL_START	{"step":1,"artifact":"docs/requirements.md"}
2026-12-04T09:15:10Z	INFO	run-travel-20261204	eval-agent	EVAL_COMPLETE	{"step":1,"overall":"PASS","completeness":0.95,"recall":0.88}
2026-12-04T09:15:11Z	INFO	run-travel-20261204	orchestrator	APPROVAL_REQUIRED	{"step":1,"artifact":"docs/requirements.md","deadline":"2026-12-05T09:15:11Z"}
```

---

## 3. Event Types

### Agent lifecycle events

| Event Type | Emitted by | Detail fields |
|------------|------------|---------------|
| `STEP_START` | orchestrator | `step`, `agent`, `task_type` |
| `STEP_COMPLETE` | agent | `step`, `artifact`, `latency_ms`, `not_found_count` |
| `STEP_FAILED` | agent / orchestrator | `step`, `agent`, `error`, `retry_count` |
| `STEP_RETRY` | orchestrator | `step`, `agent`, `retry_count`, `reason` |
| `STEP_SKIPPED` | orchestrator | `step`, `reason` |
| `STEP_STATE` | `pipeline-state.ps1` | `step`, `from`, `to`, and `story` when set (status transition in `docs/pipeline-state.json` or `docs/stories/<KEY>/pipeline-state.json`) |

### Tool call events (emitted by `trace-tool-use.ps1`)

| Event Type | Emitted by | Detail fields |
|------------|------------|---------------|
| `TOOL_CALL` | hook | `tool`, `path` or `command`, `agent` (inferred), `step` |
| `TOOL_COMPLETE` | hook | `tool`, `path`, `duration_ms`, `tokens_written` (Write/Edit) |
| `TOOL_BLOCKED` | hook | `tool`, `path`, `reason` (from hook stderr) |
| `TOOL_ERROR` | hook | `tool`, `error`, `retry_count` |

### Model / token events

| Event Type | Emitted by | Detail fields |
|------------|------------|---------------|
| `MODEL_INVOKE` | agent | `agent`, `model`, `step`, `input_tokens`, `output_tokens` |
| `CONTEXT_TRUNCATED` | agent | `agent`, `step`, `chars_omitted` |
| `BUDGET_EXCEEDED` | agent | `agent`, `step`, `budget_tokens`, `actual_tokens` |

### Evaluation events

| Event Type | Emitted by | Detail fields |
|------------|------------|---------------|
| `EVAL_START` | orchestrator | `step`, `artifact` |
| `EVAL_COMPLETE` | eval-agent | `step`, `overall`, all metric scores |
| `EVAL_BELOW_THRESHOLD` | eval-agent | `step`, `metric`, `score`, `threshold` |

### Control flow events

| Event Type | Emitted by | Detail fields |
|------------|------------|---------------|
| `APPROVAL_REQUIRED` | orchestrator | `step`, `artifact`, `deadline` |
| `APPROVAL_RECEIVED` | orchestrator | `step`, `approved_at` |
| `APPROVAL_REJECTED` | orchestrator | `step`, `feedback` |
| `CIRCUIT_OPEN` | orchestrator | `step`, `failure_count` |
| `CIRCUIT_CLOSED` | orchestrator | `step` |
| `CIRCUIT_HALF_OPEN` | orchestrator | `step` |

### Signal events

| Event Type | Emitted by | Detail fields |
|------------|------------|---------------|
| `SIGNAL` | orchestrator / hook | `signal_name` + signal-specific fields (see signals.md) |

### Secret / security events

| Event Type | Emitted by | Detail fields |
|------------|------------|---------------|
| `SECRET_DETECTED` | hook | `tool`, `file`, `pattern` |
| `SECRET_REDACTED` | agent | `file`, `field` |

### Parallel execution events

| Event Type | Emitted by | Detail fields |
|------------|------------|---------------|
| `PARALLEL_GROUP_START` | orchestrator | `step`, `group`, `task_ids` |
| `PARALLEL_GROUP_DONE` | orchestrator | `step`, `group`, `artifact_paths` |
| `PARALLEL_GROUP_FAILED` | orchestrator | `step`, `group`, `failed_task_id`, `error` |

---

## 4. Trace ID Convention

A `trace_id` identifies one complete pipeline run. Format: `run-<domain>-<YYYYMMDD>[-<seq>]`

Examples:
- `run-travel-booking-20261204` (first run on 2026-12-04)
- `run-travel-booking-20261204-2` (second run same day)

The orchestrator generates the trace_id at the start of each pipeline run and passes it
in every AgentMessage. All agents include it in every log line they write.

---

## 5. Log File Location & Rotation

- **Location:** `docs/traces/pipeline.log`
- **Rotation:** When the file exceeds 1 MB, the orchestrator renames it to
  `docs/traces/pipeline-<trace_id>.log` and starts a fresh `pipeline.log`.
- **Retention:** Rotated logs are kept for the life of the repository (committed to git).
- **Git tracking:** `docs/traces/` is committed. Never commit secrets in trace files
  (the `scan-written-secrets.ps1` hook covers this).

---

## 6. Metrics Scrape Format

For external consumption, `docs/traces/metrics.jsonl` accumulates one JSON object per step:

```json
{"trace_id":"run-travel-booking-20261204","step":1,"agent":"requirements-analyst","model":"claude-sonnet-4-6","input_tokens":3200,"output_tokens":1800,"latency_ms":47000,"tool_calls":8,"retries":0,"eval_overall":"PASS","eval_completeness":0.95,"eval_recall":0.88,"workflow_success":true,"timestamp":"2026-12-04T09:15:01Z"}
```

This file can be imported into any JSONL-compatible monitoring tool.

---

## 7. Tracing Hook Integration

The `trace-tool-use.ps1` hook (PostToolUse on all tools) writes TOOL_CALL and TOOL_COMPLETE
events automatically. Agents do not need to log tool calls manually.

Agents are responsible for logging:
- `STEP_START` (at the beginning of their invocation)
- `STEP_COMPLETE` or `STEP_FAILED` (on exit)
- `MODEL_INVOKE` (after each model call, with token counts)
- `CONTEXT_TRUNCATED` (if context was trimmed to fit budget)

Agents write log lines by appending to `docs/traces/pipeline.log` using the Write tool
(append mode: read file, append line, write back — or use Bash `>>` if permitted).

---

## 8. Error Trace Requirements

When a step fails, the trace MUST include:
1. `STEP_FAILED` event with full error message
2. The last 5 `TOOL_CALL` events before the failure (for context)
3. The `retry_count` at time of failure
4. Whether the circuit breaker is now open

This information is surfaced to the human in WF-04.

---

## 9. Observability Checklist (per step)

Before the orchestrator advances, verify these log entries exist:

- [ ] `STEP_START` for the step
- [ ] At least one `TOOL_CALL` (agent did work)
- [ ] `STEP_COMPLETE` or `STEP_FAILED`
- [ ] `EVAL_COMPLETE` with an overall score
- [ ] `APPROVAL_RECEIVED` (for steps with an approval gate)
- [ ] No `SECRET_DETECTED` without a corresponding `SECRET_REDACTED`

If any entry is missing, the orchestrator logs a WARN and requests the agent to emit it
before committing.
