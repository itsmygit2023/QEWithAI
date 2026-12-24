# Deterministic Rules

These rules are **always enforced**, regardless of context or agent. They are reusable across every pipeline step and every future extension. Each rule has an ID so it can be referenced in findings, signals, and evaluation reports.

Reference domain: **Travel Booking Platform** (see `docs/travel-booking-prd.pdf`).

> **Priority order:** `.claude/settings.json` > `CLAUDE.md` > this file.
> No rule here may contradict a `deny` entry in `settings.json`.

---

## R-01 — No Invented Data
**Always emit `Not Found` for any field, section, or value that cannot be determined from the available inputs.** Never guess, infer beyond the evidence, or fill gaps with plausible content.

Applies to: all agents, all steps.
Checked by: `eval-agent`, `validate-agent-output.ps1`.

---

## R-02 — No Secrets in Output
**Never read, log, print, or write secrets** (`.env` values, API keys, tokens, passwords,
private keys, credentials of any kind) into any artifact, log file, trace, or PR description.

Applies to: all agents, all steps.
Enforced by: `block-secrets.ps1` (PreToolUse), `scan-written-secrets.ps1` (PostToolUse).

---

## R-03 — Human Approval Before Irreversible Actions
**No irreversible action may execute without explicit human approval.** Irreversible actions
include: pushing a commit, opening a PR, writing a production artifact for the first time,
applying a code-review fix, and creating issues in Jira.

Applies to: orchestrator, jira-story-writer, implementer, pr-author.
Gate list: see `guardrails.md §3`.

---

## R-04 — Traceability Chain Intact
**Every requirement (FR-n / NFR-n) must trace through every step** that is supposed to cover
it. No requirement may be silently dropped. If a requirement cannot be covered, it must be
listed as an open item in the relevant artifact.

Chain: Jira key (`QWAC-n`) -> story (`S-n`) -> `FR-n`/`NFR-n` -> component -> task `T-n` -> test
-> PR. A Created Jira story with no requirement, task or passing test must be listed as an open
item, never dropped. Where Step 0 was skipped, the chain starts at `FR-n`.

Applies to: jira-story-writer, requirements-analyst, architect, impl-planner, implementer,
code-reviewer, verifier, pr-author.
Checked by: `eval-agent` (completeness metric), `code-reviewer` (Correctness area).

---

## R-05 — Step Order Enforced
**Steps execute in order 0 → 8. No step starts before its gate artifact exists and is
human-approved.** No step is skipped, reordered, or merged with another. Only Step 0 may be
skipped, and only by explicit human choice. Order applies **within one story**: independent user
stories (`-Story <KEY>` pipelines) may be at different steps; a story's blocked step still gates
that story's later steps.

Applies to: orchestrator.
Enforced by: `check-step-artifacts.ps1` (Stop hook).

---

## R-06 — One Task at a Time (Step 5)
**Within Step 5, the implementer works on one task per invocation.** Parallel tasks (tagged
`parallel-group` in `impl-plan.md`) are run by separate implementer instances, not by one
instance jumping between tasks.

Applies to: implementer, orchestrator (Step 5 routing).
Configuration: `agent-config.md §7`.

---

## R-07 — Tests Accompany Every Behaviour Change
**Every source file written or modified in `src/` must have a corresponding test** in
`tests/` covering: the happy path AND at least one error/edge case (`Not Found`, missing
field, API failure, empty input).

Applies to: implementer.
Checked by: `validate-agent-output.ps1`, `verifier`.

---

## R-08 — Never Merge
**No agent, skill, or hook may merge a PR**, by any route (`git merge`, `gh pr merge`,
`mcp__github__merge_pull_request`, or any equivalent). The human merges.

Applies to: all agents.
Enforced by: `settings.json` (deny rules), pr-author instructions.

---

## R-09 — Minimal Context Passing
**Agents receive only the context slice they need** (see `agent-config.md §1`). The orchestrator
must not pass raw conversation history, unrelated files, or other agents' outputs unless
explicitly listed as inputs for that step.

Applies to: orchestrator.
Rationale: controls token usage, reduces prompt injection surface.

---

## R-10 — Deterministic Failure Reporting
**Failed steps are reported with the exact error or blocker.** An agent that cannot complete its task MUST NOT silently produce a partial artifact and claim success. It MUST set `output.status = "failed"` or `"partial"`, include `output.error`, and list what is missing in `output.not_found_items`.

Applies to: all agents.
Enforced by: orchestrator (gate checks), eval-agent (workflow_success metric).

---

## R-11 — Commit Granularity
**Each SDLC artifact is committed in its own commit** with the prescribed message prefix
(`docs:`, `feat:`, `test:`, etc.). No multi-artifact commits. No commits without an artifact.

Applies to: orchestrator, implementer, pr-author.
Example commit messages:
- `docs: add requirements` (Step 1)
- `docs: add architecture` (Step 2)
- `feat(search-service): implement flight search` (Step 5, one task)

---

## R-12 — Hook Exit Code Protocol
**Hook scripts communicate via exit codes only:**
- Exit 0: allow (no issue)
- Exit 2: block (emit message to stderr; Claude sees the message and must not retry the same call)
- Any other non-zero exit: treated as a transient error; orchestrator retries per `agent-config.md §2`

Applies to: all hooks in `.claude/hooks/`.

---

## R-13 — Agent Self-Description
**Each agent declares its own version and name** in every output artifact's header comment
(for Markdown files, in a metadata comment block). Format:
```
<!-- agent: <name> | version: <YYYY-MM-DD> | step: <n> | trace: <trace_id> -->
```
This enables the observability layer to correlate artifacts with pipeline runs.

Applies to: all agents that write Markdown artifacts.
Checked by: `trace-tool-use.ps1`.

---

## R-14 — No Production Code Before Design Review
**No file under `src/` may be written before `docs/design-review.md` and `docs/impl-plan.md`
both exist.** The `validate-agent-output.ps1` hook enforces this gate.

Applies to: implementer.
Enforced by: `validate-agent-output.ps1`, orchestrator gate check.

---

## R-15 — Evaluation Before Advance
**The eval-agent MUST run on every step artifact before the orchestrator advances to the
next step.** If the eval score is below threshold (see `evaluation-framework.md §4`), the
step must be re-run once before human escalation.

Applies to: orchestrator, eval-agent.
Threshold table: `evaluation-framework.md §4`.

---

## R-16 — Story Isolation
**When a story key is in play, an agent reads and writes only that story's folder.** Step 1-4, 6
and 7 artifacts live in `docs/stories/<KEY>/`; the shared `docs/architecture.md` is a read-only
baseline (only `pr-author` folds the approved story delta into it at Step 8). No agent writes
another story's folder. Full path map: `story-scope.md`.

Applies to: all agents running in story mode, orchestrator.
Enforced by: `validate-agent-output.ps1` (uses `CLAUDE_STORY_ID`), `pipeline-state.ps1`
(refuses Step 1-8 updates without `-Story` once story pipelines exist).

---

## R-17 — Run Scope
**When a run id is in play, an agent reads and writes only that run's folder.** Every `docs/` path
moves to `docs/runs/<run>/` (state, documents, `stories/<KEY>/`, evals, traces). No agent writes
another run's folder or the legacy shared `docs/` files while a run is active. A run is chosen only
explicitly (`CLAUDE_RUN_ID` / `-Run`), never implicitly. Full path map: `run-scope.md`.

Applies to: all agents running in run mode, orchestrator.
Enforced by: `validate-agent-output.ps1` (uses `CLAUDE_RUN_ID`), `pipeline-state.ps1` (`-Run`),
logging hooks (`run-scope.ps1`).
