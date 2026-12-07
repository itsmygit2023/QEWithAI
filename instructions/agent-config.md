# Agent Configuration: Budgets, Retries, Timeouts & Circuit Breakers

Reference domain: **Travel Booking Platform** (see `docs/travel-booking-prd.pdf`).
This configuration governs every agent in the SDLC pipeline that builds the travel booking system.

> **Priority order:** `.claude/settings.json` > `CLAUDE.md` > this file.
> Never override a `deny` rule from `settings.json`.

---

## 1. Context / Token Budgets

Each agent receives only the context it needs. The orchestrator trims input before passing it.

| Agent | Max input tokens | Max output tokens | Notes |
|-------|-----------------|------------------|-------|
| `orchestrator` | 4 000 | 1 000 | Passes minimal context slices to subagents |
| `jira-story-writer` | 8 000 | 4 000 | PRD path or requirements.md only; Jira responses trimmed to keys + summaries |
| `requirements-analyst` | 8 000 | 4 000 | Full user story + prior answers only |
| `architect` | 10 000 | 6 000 | requirements.md + traceability skeleton |
| `design-reviewer` | 10 000 | 5 000 | architecture.md + requirements.md |
| `impl-planner` | 10 000 | 5 000 | architecture.md + design-review.md + requirements.md |
| `implementer` | 12 000 | 8 000 | One task slice from impl-plan + relevant arch section |
| `code-reviewer` | 10 000 | 5 000 | Diff + requirements.md (no unrelated files) |
| `verifier` | 10 000 | 5 000 | Test output + verification checklist |
| `pr-author` | 6 000 | 3 000 | verification-report.md + CHANGELOG.md |
| `eval-agent` | 6 000 | 3 000 | Step artifact + eval rubric only |

**Enforcement rules:**
- The orchestrator MUST NOT pass raw conversation history to subagents.
- Pass only the specific artifact(s) listed in the Notes column above.
- If the required input exceeds the budget, summarise to fit; never truncate silently — emit `[TRUNCATED — <n> chars omitted]`.

---

## 2. Retry Policy

| Condition | Max retries | Back-off | Action on exhaustion |
|-----------|-------------|----------|----------------------|
| Subagent returns empty or malformed output | 2 | 5 s, 15 s | Escalate to orchestrator → human |
| Tool call fails (I/O error, permission denied) | 3 | 2 s, 5 s, 15 s | Log error, emit `Not Found`, continue |
| Hook blocks a tool call (exit 2) | 0 | — | Surface the blocked message; do NOT retry the same call |
| Artifact file not found at gate check | 0 | — | Stop pipeline; ask human to approve the previous step |
| Eval score below threshold (see §6) | 1 | — | Re-run step once; if still below threshold, escalate |

---

## 3. Timeouts

| Scope | Timeout | Action on expiry |
|-------|---------|-----------------|
| Single tool call (Read, Write, Bash, etc.) | 30 s | Abort, log timeout, retry per §2 |
| Subagent invocation (full step) | 10 min | Abort, log timeout, return partial output with `[TIMEOUT]` prefix |
| Human approval gate | 24 h | Nag once at 1 h, once at 12 h; halt and emit `[AWAITING APPROVAL]` |
| Full pipeline run | 7 days | Steward mode warning; still never force-merge |

---

## 4. Iteration & Tool-Call Limits

| Agent | Max tool calls per step | Max self-iterations |
|-------|------------------------|---------------------|
| `jira-story-writer` | 20 (draft: 5; create: 1 search + 1 create per story) | 2 |
| `requirements-analyst` | 10 | 3 (per clarification round) |
| `architect` | 15 | 2 |
| `design-reviewer` | 12 | 2 |
| `impl-planner` | 10 | 2 |
| `implementer` | 25 | 5 (per task; each test-fix loop = 1 iteration) |
| `code-reviewer` | 15 | 2 |
| `verifier` | 20 | 3 |
| `pr-author` | 10 | 2 |
| `eval-agent` | 8 | 1 |
| `orchestrator` | 5 (routing calls only) | — |

If an agent reaches its tool-call limit, it MUST stop, report current state, and ask the
orchestrator (or human) how to proceed. It MUST NOT silently continue.

---

## 5. Circuit Breaker

Tripped when **3 consecutive step executions** fail (empty output, timeout, or eval score
below threshold) without human intervention.

**Tripped state:**
- All subagent invocations are paused.
- Orchestrator emits: `[CIRCUIT OPEN] Pipeline halted after 3 consecutive failures at Step <n>.`
- Human must explicitly type `/reset-pipeline` or approve a manual fix before resuming.
- After a successful step execution, the failure counter resets to 0.

**Half-open probe:** after human approval, one step is allowed; if it succeeds the circuit
closes; if it fails again the circuit stays open.

---

## 6. Failure & Fallback Handling

| Failure | Primary action | Fallback |
|---------|----------------|----------|
| Subagent produces no artifact | Retry (§2); if exhausted → escalate | Human writes the artifact manually; orchestrator continues |
| Subagent invents data (no `Not Found` for missing fields) | Eval agent flags it; orchestrator re-runs step | Human corrects the artifact |
| Secret detected in output (hook exit 2) | Block write; redact and re-run | Human reviews output before commit |
| Eval score < threshold | Re-run step once | Surface to human with score details |
| GitHub MCP unavailable (Step 8) | Fall back to `gh pr create` | Human opens PR manually; PR link recorded in CHANGELOG.md |
| Test suite fails (Step 7) | Send back to `implementer` (Step 5) | Re-run Step 6 → Step 7 |

---

## 7. Parallel Execution Map

Sequential steps are the default. Parallelism is permitted **only** in Step 5.

| Step | Execution | Condition for parallel |
|------|-----------|----------------------|
| Steps 1–4 | Sequential | Always — each depends on the previous artifact |
| Step 5 (Implementation) | **Parallel** within the step | Tasks in `impl-plan.md` with no shared dependencies may run concurrently (e.g., `auth-service` and `search-service` in the travel booking platform are independent) |
| Steps 6–8 | Sequential | Always — review/verify/PR depend on a stable `src/` |

**Step 5 parallelism rules:**
1. The impl-planner tags independent task groups: `parallel-group: A`, `parallel-group: B`, etc.
2. The orchestrator spawns one `implementer` subagent per group simultaneously.
3. Each implementer writes to a distinct path and runs its own tests.
4. The orchestrator waits for ALL parallel tasks before proceeding to Step 6.
5. If any parallel task fails, the orchestrator halts the group and falls back to sequential.
