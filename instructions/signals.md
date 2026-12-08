# Signals: Events, Conditions & Triggers

Signals are named events that the pipeline emits when a condition is met. They are **read-only
observations** — they do not execute anything themselves. The orchestrator (or a hook) reacts
to a signal by selecting an action from the workflow table in `workflows.md`.

Reference domain: **Travel Booking Platform** (see `docs/travel-booking-prd.pdf`).

---

## Signal Catalogue

Each signal carries a standard envelope embedded in the trace log (see `observability.md §2`):
```
SIGNAL | <signal_name> | trace=<trace_id> | step=<n> | agent=<name> | at=<ISO-8601>
```

---

### STEP_COMPLETE
**Condition:** A subagent finishes its step, writes its artifact, and returns
`output.status = "success"`.

**Payload fields:**
- `step`: integer 0–8
- `artifact_path`: path to the written file
- `agent`: name of the subagent

**Triggers (see workflows.md):**
- `WF-01` → orchestrator runs eval-agent on the artifact
- `WF-02` → orchestrator presents artifact to human for approval gate

---

### STEP_FAILED
**Condition:** A subagent returns `output.status = "failed"` or times out.

**Payload fields:**
- `step`: integer 0–8
- `agent`: name of the subagent
- `error`: error message or `TIMEOUT`
- `retry_count`: how many times already retried

**Triggers:**
- If `retry_count < max_retries` → `WF-03` (retry step)
- If `retry_count >= max_retries` → `WF-04` (escalate to human)
- If 3 consecutive → `WF-10` (open circuit breaker)

---

### EVAL_BELOW_THRESHOLD
**Condition:** eval-agent scores a step artifact below the minimum for any metric
(see `evaluation-framework.md §4`).

**Payload fields:**
- `step`: integer 0–8
- `metric`: which metric failed (e.g., `completeness`)
- `score`: actual score
- `threshold`: required minimum
- `artifact_path`: path evaluated

**Triggers:**
- First occurrence → `WF-05` (re-run step once)
- Second consecutive occurrence → `WF-04` (escalate to human with score details)

---

### SECRET_DETECTED
**Condition:** `scan-written-secrets.ps1` or `block-secrets.ps1` exits with code 2.

**Payload fields:**
- `tool`: which tool was blocked (Read / Write / Edit / Bash)
- `file`: file path involved
- `pattern`: which pattern matched

**Triggers:**
- Always → `WF-06` (block write, redact, re-run step)
- Always → emit `[SECRET_DETECTED]` in trace log at ERROR level

---

### APPROVAL_REQUIRED
**Condition:** Orchestrator reaches an approval gate (see `guardrails.md §3`) and is
waiting for the human.

**Payload fields:**
- `step`: integer 0–8
- `artifact_path`: artifact awaiting approval
- `deadline`: ISO-8601 timestamp (now + 24 h)

**Triggers:**
- Immediately → `WF-07` (present summary to human, await approval)
- At `deadline - 23h` → `WF-08` (send 1-hour nag)
- At `deadline - 12h` → `WF-08` (send 12-hour nag)
- At `deadline` → `WF-09` (halt pipeline, emit `[AWAITING APPROVAL]`)

---

### CIRCUIT_OPEN
**Condition:** 3 consecutive step failures (STEP_FAILED signals) without a successful step
in between.

**Payload fields:**
- `step`: the step that tripped the circuit
- `failure_count`: always 3

**Triggers:**
- Always → `WF-10` (halt pipeline, emit `[CIRCUIT OPEN]`)
- Reset by: human typing `/reset-pipeline`

---

### TIMEOUT
**Condition:** A tool call or subagent invocation exceeds its timeout
(see `agent-config.md §3`).

**Payload fields:**
- `scope`: `tool_call` | `subagent`
- `agent`: name of the agent
- `tool`: tool name (if scope = tool_call)
- `elapsed_ms`: actual elapsed time

**Triggers:**
- `scope = tool_call` → retry per `agent-config.md §2`, then escalate
- `scope = subagent` → `WF-04` (escalate to human)

---

### PARALLEL_GROUP_DONE
**Condition:** All `implementer` instances in a parallel group finish successfully (Step 5).

**Payload fields:**
- `parallel_group`: group label (e.g., `A`)
- `task_ids`: list of task IDs completed
- `artifact_paths`: list of files written

**Triggers:**
- Always → orchestrator checks if all groups are done; if yes → advance to Step 6
- Always → `WF-01` (run eval-agent on all produced artifacts)

---

### PARALLEL_GROUP_FAILED
**Condition:** Any `implementer` instance in a parallel group fails (Step 5).

**Payload fields:**
- `parallel_group`: group label
- `failed_task_id`: which task failed
- `error`: error message

**Triggers:**
- Always → `WF-11` (halt parallel group, fall back to sequential for failed task)

---

### HOOK_BLOCKED
**Condition:** Any PreToolUse hook exits with code 2 (not just secret hooks).

**Payload fields:**
- `hook`: hook script name
- `tool`: tool that was blocked
- `reason`: stderr message from hook

**Triggers:**
- Always → surface message to agent; agent must not retry the same call
- Always → log at WARN level in trace

---

### REVIEW_FAIL
**Condition:** At least one code-reviewer scope returns verdict FAIL in `docs/code-review.md`.
**Triggers:** `WF-14` (review fix-loop, max 2 rounds).

---

### TEST_FAIL
**Condition:** The verifier reports failing tests in `docs/verification-report.md`.
**Triggers:** `WF-14` (test fix-loop, max 2 rounds).

---

### BUDGET_80
**Condition:** An agent has consumed 80% of its token budget (`agent-config.md §1`). Emitted by `.claude/hooks/enforce-budget.ps1`.
**Triggers:** warn the orchestrator; the agent shrinks its context and avoids non-essential tool calls.

---

### BUDGET_EXCEEDED
**Condition:** An agent has reached its token budget. Emitted by `.claude/hooks/enforce-budget.ps1`.
**Triggers:** halt the agent with `status = "needs_human"`; the orchestrator surfaces partial output.

---

### SCHEMA_INVALID
**Condition:** An `AgentMessage` envelope fails validation against `schemas/agent-message.schema.json`.
**Triggers:** one repair retry by the sending agent; if still invalid, `status = "failed"` and escalate (WF-04).

---

### EVAL_REGRESSION
**Condition:** An eval score drops below the thresholds in `evaluation-framework.md`.
**Triggers:** block advance to Step 8; surface the failing metrics; await human instruction (no auto-rerun).

---

### REQ_CHANGED
**Condition:** The SHA-256 of `docs/requirements.md` differs from the hash recorded at Step 1 approval.
**Triggers:** invalidate approvals after Step 1 and restart from Step 2 (rule R-01).

---

## Signal Emission Protocol

Signals are not actual function calls — they are structured log entries.
The tracing hook (`trace-tool-use.ps1`) emits signals automatically for tool-level events.
Agents emit signals for logical events by writing a line to `docs/traces/pipeline.log`:

```
SIGNAL | <name> | trace=<id> | step=<n> | agent=<name> | at=<ISO-8601> | <key=value ...>
```

The orchestrator reads the log file at the start of each step to detect any pending signals
from the previous step before proceeding.
