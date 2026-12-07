# Guardrails: Input/Output Validation, Approval Gates & Least-Privilege Access

Reference domain: **Travel Booking Platform** (see `docs/travel-booking-prd.pdf`).
These guardrails apply to every agent and tool call in the pipeline.

> **Priority order:** `.claude/settings.json` > `CLAUDE.md` > this file.

---

## 1. Input Validation Rules

Every agent MUST validate its inputs before processing. Reject and report any that fail.

### 1.1 Artifact existence
Before starting, verify every required input file exists:
```
artifact_paths in input.artifact_paths → each path MUST exist on disk
```
If a required file is absent: emit `Not Found`, record it in `output.not_found_items`, and
stop. Do NOT fabricate its contents.

### 1.2 Forbidden input patterns
No agent may read, log, or process content that matches any of:
- File path pattern: `(\.env(\.[\w-]+)?|[\w.-]*\.(pem|key|pfx|p12)|id_rsa|credentials\.json|secrets?[/\\])`
- String content pattern: `(api[_-]?key|secret|token|password)\s*[:=]\s*["'][^"']{8,}["']`
- AWS key pattern: `AKIA[0-9A-Z]{16}`
- GitHub token pattern: `gh[pousr]_[A-Za-z0-9]{36,}`
- Private key header: `-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----`

The `block-secrets.ps1` hook enforces this at the tool level. Agents must also enforce it
at the content level before writing any output.

### 1.3 Context budget enforcement
The agent MUST check that its received input is within its token budget (see `agent-config.md §1`).
If the input exceeds the budget: truncate non-essential context (not requirements), emit
`[TRUNCATED — <n> chars omitted]` at the truncation point, and proceed.

### 1.4 Agent-message schema validation
Every agent invocation MUST pass a message that conforms to `schemas/agent-message.schema.json`.
Required fields: `message_id`, `trace_id`, `from_agent`, `to_agent`, `step`, `task_type`, `input`.
If any required field is missing: return `status: failed` with `error: "Invalid message schema"`.

---

## 2. Output Validation Rules

### 2.1 Required sections gate
Before completing, each agent verifies its artifact contains all required sections
(see per-agent instructions in `instructions/`). Missing sections → emit `Not Found` for
those sections; do NOT omit them silently.

### 2.2 No invented data
Every field that cannot be determined from the input MUST be written as the literal string
`Not Found`. Plausible but unverified content is NOT acceptable. The eval-agent checks this.

### 2.3 No secret leakage in output
After writing any file, the `scan-written-secrets.ps1` hook scans the content automatically.
Agents must also self-check: before calling Write or Edit, scan the content being written
against the forbidden patterns in §1.2.

### 2.4 Artifact path correctness
Agents MUST write artifacts to the path specified in CLAUDE.md:
- `docs/requirements.md`, `docs/architecture.md`, `docs/design-review.md`, etc.
Writing to any path outside `docs/`, `src/`, or `tests/` requires explicit orchestrator approval.

### 2.5 Traceability
Every requirement in `docs/requirements.md` MUST be traceable to at least one:
- Component in `architecture.md`
- Task in `impl-plan.md`
- Test in `tests/`
- Finding in `code-review.md` or `verification-report.md`

If a requirement is not covered, the responsible agent MUST flag it explicitly rather than
leaving it silently uncovered.

---

## 3. Approval Gates (High-Impact Actions)

The following actions require **explicit human approval** before execution.
"Explicit" means the human types a confirmation; silence or timeout is NOT approval.

| Action | Gate owner | What the human approves |
|--------|------------|------------------------|
| Writing `docs/requirements.md` for the first time | orchestrator | Reviewed and correct requirements |
| Writing `docs/architecture.md` | orchestrator | Architecture decisions and trade-offs |
| Writing `docs/design-review.md` + architecture updates | orchestrator | Each High/Med finding decision |
| Writing `docs/impl-plan.md` | orchestrator | Task order and dependencies |
| Proposing a code change (Step 5) | implementer | File + approach before writing |
| Pushing to remote + opening a PR (Step 8) | orchestrator | Branch name, PR description |
| Any `git push` command | orchestrator | Never auto-push; always confirm |
| Applying a code-review FAIL fix | orchestrator | Fix approach before applying |
| Running the eval-agent on a step artifact | automatic | No human gate (non-destructive) |
| Resetting the circuit breaker | orchestrator | Human types `/reset-pipeline` |

**Gate enforcement:**
1. The orchestrator presents the artifact summary and waits.
2. If the human responds with anything other than clear approval, treat as "not approved".
3. After approval, record `approved_at: <timestamp>` in the trace log.
4. The `check-step-artifacts.ps1` Stop hook reports gate status after every session stop.

---

## 4. Least-Privilege Tool Access

Agents receive only the tools they need. The `tools:` field in each `.claude/agents/*.md`
definition is authoritative. The table below documents the rationale.

| Agent | Allowed tools | Denied (explicitly) | Rationale |
|-------|---------------|---------------------|-----------|
| `jira-story-writer` | Read, Glob, Grep, Write, mcp__atlassian__* (create/search/read only) | Bash, Edit, mcp__github__*, Jira edit/transition/delete | Only agent allowed to write to Jira; creates only after human approval |
| `requirements-analyst` | Read, Glob, Grep, Write | Bash, Edit, mcp__github__* | No code execution; Write needed for docs/ only |
| `architect` | Read, Glob, Grep, Write | Bash, Edit, mcp__github__* | No code execution |
| `design-reviewer` | Read, Glob, Grep, Write, Edit | Bash, mcp__github__* | Edit needed to update architecture.md |
| `impl-planner` | Read, Glob, Grep, Write | Bash, Edit, mcp__github__* | No code execution |
| `implementer` | Read, Glob, Grep, Write, Edit, Bash | mcp__github__* | Bash needed to run tests |
| `code-reviewer` | Read, Glob, Grep, Bash, Write | Edit, mcp__github__* | No source code modification |
| `verifier` | Read, Glob, Grep, Write, Edit, Bash | mcp__github__* | Bash needed to run full suite |
| `pr-author` | Read, Glob, Grep, Edit, Write, Bash, mcp__github__create_pull_request, mcp__github__list_pull_requests, mcp__github__pull_request_read | mcp__github__merge_pull_request | No merge allowed |
| `eval-agent` | Read, Glob, Grep, Write | Bash, Edit, mcp__github__* | Read-only evaluation |
| `orchestrator` | Agent, Read, Glob, Grep, Bash, AskUserQuestion | Write, Edit, mcp__github__* | Routes only; never authors artifacts |

**Global deny rules** (enforced in `.claude/settings.json`):
- `Bash(git push --force:*)` — Never force-push
- `Bash(git merge:*)` — Never merge
- `Bash(gh pr merge:*)` — Never merge
- `mcp__github__merge_pull_request` — Never merge
- `Bash(rm -rf:*)` — Never delete recursively without confirmation
- `Read(.env)`, `Read(.env.*)`, `Read(**/*.pem)`, `Read(**/*.key)`, `Read(**/secrets/**)` — Never read secrets

---

## 5. Output Schema Validation Checklist

The `validate-agent-output.ps1` hook runs after every Write/Edit and checks:

| Check | Pass condition |
|-------|---------------|
| Artifact written to correct path | Path matches expected from CLAUDE.md pipeline table |
| All required sections present | Per-agent section list (see instructions/) |
| No `Not Found` section left blank | Every `Not Found` has an explanation |
| No secret patterns in content | Zero matches for patterns in §1.2 |
| Mermaid diagrams present (Steps 2–3) | `graph` or `sequenceDiagram` present in architecture.md |
| FR/NFR traceability table present (Step 2) | Table with FR-n / NFR-n rows present |
| Test files accompany code (Step 5) | For each `src/**` written, a matching `tests/**` exists |

If any check fails, the hook emits a warning message; the agent must fix before the
orchestrator approves the step.
