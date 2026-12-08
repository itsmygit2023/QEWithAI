# Workflows: Sequential & Parallel Execution Routing

This file defines every named workflow (WF-nn) referenced in `signals.md`.
The orchestrator selects a workflow by matching the incoming signal to the trigger table.

Reference domain: **Travel Booking Platform** (see `docs/travel-booking-prd.pdf`).

---

## Main Pipeline Flow

```
  ┌────────────────────────────────────────────────────────────────────┐
  │                      ORCHESTRATOR / ROUTER                         │
  │  Reads signals.md → selects WF → dispatches subagent message       │
  │  Enforces: step order, approval gates, retries, circuit breaker     │
  └───────────────────┬────────────────────────────────────────────────┘
                      │
         Sequential steps (always in order)
                      │
   ┌──────────────────▼──────────────────────────────────────────────┐
   │  Step 0: jira-story-writer    → docs/jira-stories.md + Jira QWAC│
   │  Step 1: requirements-analyst → docs/requirements.md            │
   │  Step 2: architect            → docs/architecture.md            │
   │  Step 3: design-reviewer      → docs/design-review.md           │
   │  Step 4: impl-planner         → docs/impl-plan.md               │
   └──────────────────┬──────────────────────────────────────────────┘
                      │
         Step 5: Implementation — may run in PARALLEL within step
                      │
   ┌──────────────────▼──────────────────────────────────────────────┐
   │  Orchestrator reads impl-plan.md → identifies parallel groups    │
   │                                                                   │
   │  ┌─────────────────┐    ┌─────────────────┐                     │
   │  │ Group A         │    │ Group B         │   (concurrent)       │
   │  │ implementer-A   │    │ implementer-B   │                     │
   │  │ e.g. auth-svc   │    │ e.g. search-svc │                     │
   │  └────────┬────────┘    └────────┬────────┘                     │
   │           └─────────────┬────────┘                              │
   │                         ▼                                        │
   │          Wait for ALL groups (PARALLEL_GROUP_DONE signal)        │
   └──────────────────────────────────────────────────────────────────┘
                      │
         Sequential again
                      │
   ┌──────────────────▼──────────────────────────────────────────────┐
   │  Step 6: code-reviewer → docs/code-review.md                    │
   │  Step 7: verifier      → docs/verification-report.md            │
   │  Step 8: pr-author     → PR + CHANGELOG.md                      │
   └─────────────────────────────────────────────────────────────────┘
```

---

## Workflow Definitions

### WF-01 — Run Eval After Step
**Triggered by:** STEP_COMPLETE
**Execution:** Sequential (runs after the step, before the approval gate)

```
1. Orchestrator sends AgentMessage{to: "eval-agent", task_type: "eval",
   input: {artifact_paths: [<step artifact>]}}
2. eval-agent returns eval scores in output.eval_scores
3. If any score < threshold → emit EVAL_BELOW_THRESHOLD → WF-05
4. If all scores ≥ threshold → emit APPROVAL_REQUIRED → WF-07
```

---

### WF-02 — Present Artifact for Approval
**Triggered by:** WF-01 (scores pass) or direct orchestrator action
**Execution:** Sequential

```
1. Orchestrator summarises artifact (key sections + any Not Found items)
2. Orchestrator presents eval scores to human
3. Emit APPROVAL_REQUIRED signal
4. Wait for human response (AskUserQuestion)
5. If approved → WF-11 (commit) → advance to next step
6. If rejected → human provides feedback → orchestrator re-runs step
```

---

### WF-03 — Retry Step
**Triggered by:** STEP_FAILED (retry_count < max_retries)
**Execution:** Sequential

```
1. Orchestrator increments retry_count in AgentMessage.meta
2. Orchestrator re-sends the message with task_type: "retry",
   input.retry_reason: <error from previous attempt>
3. If step succeeds → WF-01
4. If step fails again → WF-03 (until max_retries exhausted) → WF-04
```

---

### WF-04 — Escalate to Human
**Triggered by:** STEP_FAILED (retries exhausted), EVAL_BELOW_THRESHOLD (second time), TIMEOUT (subagent)
**Execution:** Sequential

```
1. Orchestrator emits a clear error summary: step, error, retry history
2. Orchestrator presents options to human (AskUserQuestion):
   - [A] Provide more context and re-run step
   - [B] Write the artifact manually and approve it
   - [C] Skip step (only valid if orchestrator deems step optional — currently none are)
3. Human selects option; orchestrator executes accordingly
```

---

### WF-05 — Re-Run Step (Eval Failure)
**Triggered by:** EVAL_BELOW_THRESHOLD (first occurrence)
**Execution:** Sequential

```
1. Orchestrator sends AgentMessage with task_type: "retry",
   input.retry_reason: "Eval score <metric>=<score> below threshold <threshold>.
   Focus on: <specific guidance per metric>."
2. Agent re-runs; if score improves → WF-07
3. If score still below threshold on second attempt → WF-04
```

**Metric-specific guidance injected into retry_reason:**
- `accuracy < 0.85`: "Verify every FR maps to an acceptance criterion."
- `completeness < 0.80`: "All required sections must be present; use 'Not Found' not omission."
- `recall < 0.80`: "Every requirement from requirements.md must be referenced."
- `relevance < 3`: "Align content to travel booking domain; remove generic filler."

---

### WF-06 — Secret Detected Remediation
**Triggered by:** SECRET_DETECTED
**Execution:** Sequential (blocks current tool call)

```
1. Hook blocks the write (exit 2)
2. Orchestrator receives block message
3. Orchestrator instructs agent to redact the secret and replace with Not Found or env-var reference
4. Agent re-runs the Write/Edit without the secret
5. If secret appears again → WF-04 (escalate; do not retry indefinitely)
```

---

### WF-07 — Await Human Approval
**Triggered by:** APPROVAL_REQUIRED
**Execution:** Sequential (blocking)

```
1. Orchestrator presents artifact summary + eval scores
2. Use AskUserQuestion to get explicit approval
3. Record approval timestamp in trace log
4. If approved → WF-11 (commit artifact)
5. If rejected → capture feedback, re-run step with feedback
```

---

### WF-08 — Approval Reminder
**Triggered by:** APPROVAL_REQUIRED (at 1h and 12h timeouts)
**Execution:** Sequential (non-blocking nudge)

```
1. Orchestrator emits a reminder: "[REMINDER] Step <n> artifact is awaiting your approval."
2. No action taken; waiting continues
```

---

### WF-09 — Approval Deadline Halt
**Triggered by:** APPROVAL_REQUIRED (at 24h timeout)
**Execution:** Sequential

```
1. Orchestrator emits: "[AWAITING APPROVAL] Pipeline paused. Step <n> artifact has been
   waiting > 24h. Resume by approving or rejecting docs/<artifact>."
2. Pipeline halts; no further automated steps
```

---

### WF-10 — Circuit Breaker Open
**Triggered by:** CIRCUIT_OPEN signal (3 consecutive failures)
**Execution:** Sequential

```
1. Orchestrator emits: "[CIRCUIT OPEN] Pipeline halted after 3 consecutive failures at Step <n>."
2. All subagent invocations blocked
3. Human must type /reset-pipeline to enter half-open state
4. Half-open: one probe step allowed; if success → circuit closes; if failure → circuit stays open
```

---

### WF-11 — Commit Approved Artifact
**Triggered by:** WF-07 (approval received)
**Execution:** Sequential

```
1. Orchestrator runs: git add <artifact_path>
2. Orchestrator runs: git commit -m "<message per R-11>\n\nCo-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
3. Orchestrator logs: SIGNAL | STEP_COMPLETE | ...
4. Advance to next step
```

---

### WF-12 — Step 5 Parallel Dispatch
**Triggered by:** Orchestrator entering Step 5
**Execution:** Parallel (within step)

```
1. Orchestrator reads docs/impl-plan.md
2. Identifies tasks tagged with the same parallel-group label that have no cross-dependencies
3. For each independent group: dispatch one implementer AgentMessage concurrently
   e.g. Travel Booking Platform:
     Group A: auth-service (FR-1, FR-2)         → no dependency on Group B
     Group B: search-service (FR-3, FR-4, FR-5) → no dependency on Group A
     Group C: payment-service (FR-8)            → depends on Group A (run after A)
4. Wait for PARALLEL_GROUP_DONE from each group before proceeding to Step 6
5. If PARALLEL_GROUP_FAILED for any group → WF-13
```

---

### WF-13 — Parallel Group Failure Fallback
**Triggered by:** PARALLEL_GROUP_FAILED
**Execution:** Sequential (fallback)

```
1. Halt the failed group
2. Log which task failed and why
3. Re-run the failed task in sequential mode (task_type: "retry")
4. Other groups that already completed keep their output
5. After fallback task succeeds → emit PARALLEL_GROUP_DONE → continue WF-12
```

---

### WF-14 — Fix Loop (REVIEW_FAIL / TEST_FAIL)
**Trigger:** `REVIEW_FAIL` (Step 6) or `TEST_FAIL` (Step 7). Sequential; never parallel.

1. `implementer` reads the FAIL findings (`docs/code-review.md` or `docs/verification-report.md`)
   and fixes `src/` and `tests/`.
2. `code-reviewer` re-reviews (mark each finding FIXED / PARTIAL / REMAINS) or `verifier`
   re-runs the full suite.
3. On pass, emit `STEP_COMPLETE`. After **2 rounds** without a pass, emit `needs_human` and
   escalate (WF-04).

---

### WF-15 — Review Fan-Out (Step 6)
Up to 3 scoped `code-reviewer` instances run in parallel, one per scope:

| Scope | Focus | Output section |
|-------|-------|----------------|
| security | auth, injection, secrets, OWASP Top-10, input validation | `## Security Findings` |
| tests | FR/NFR coverage, assertion quality, boundary and negative cases | `## Test Coverage Findings` |
| clarity-dry | clarity, DRY, function length, naming, dead code | `## Clarity & DRY Findings` |

Findings are merged into `docs/code-review.md`, de-duplicated and sorted by severity
(critical > high > medium > low). All pass: advance to Step 7. Any FAIL: emit `REVIEW_FAIL` (WF-14).

---

## Step 5 Parallel-Group Example (Travel Booking Platform)

The impl-planner tags tasks in `docs/impl-plan.md` with a `parallel-group` column.
Example for the travel booking system:

| Task ID | Component | Parallel Group | Depends on |
|---------|-----------|---------------|------------|
| T-01 | Scaffolding | — | — |
| T-02 | Auth Service | A | T-01 |
| T-03 | Search Service | B | T-01 |
| T-04 | Hotel API client | B | T-01 |
| T-05 | Payment Service | C | T-02 (Group A) |
| T-06 | Booking Manager | D | T-02, T-03, T-04 |
| T-07 | Notifications | E | T-02 |

**Orchestrator routing:**
1. Run T-01 (sequential — foundation)
2. Run T-02 (Group A) ‖ T-03 + T-04 (Group B) in parallel
3. After A and B done → run T-05 (Group C)
4. After C done → run T-06 (Group D) and T-07 (Group E) in parallel
