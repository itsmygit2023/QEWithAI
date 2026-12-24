# Instructions

Project-wide instruction documents that the SDLC agents and skills should follow, e.g. coding
conventions, documentation style, review rules, or prompt guidelines.

- One topic per file, named in kebab-case (e.g. `coding-standards.md`).
- Naming convention: `<agent>-agent-instructions.md` = read by exactly one subagent (per-agent).
  Files without that suffix (e.g. `guardrails.md`, `rules.md`) are cross-cutting specs that apply
  to all agents. Do not rename either kind without updating every reference in `CLAUDE.md`,
  `.claude/agents/`, `.claude/skills/` and `.claude/hooks/`.
- Instructions must not contradict `../CLAUDE.md`; if they do, `CLAUDE.md` wins.
- Never put secrets (`.env` values, keys, tokens, credentials) in these files.
- Missing information is written as the literal string `Not Found`, never invented.

---

## Per-agent instructions

One file per subagent, in pipeline order. Each mirrors its definition in `../.claude/agents/`.

| # | Step | Agent | Instructions |
|---|------|-------|--------------|
| 0 | Jira stories (optional) | `jira-story-writer` | [jira-story-writer-agent-instructions.md](jira-story-writer-agent-instructions.md) |
| 1 | Requirements | `requirements-analyst` | [requirements-analyst-agent-instructions.md](requirements-analyst-agent-instructions.md) |
| 2 | Architecture | `architect` | [architect-agent-instructions.md](architect-agent-instructions.md) |
| 3 | Design review | `design-reviewer` | [design-reviewer-agent-instructions.md](design-reviewer-agent-instructions.md) |
| 4 | Implementation plan | `impl-planner` | [impl-planner-agent-instructions.md](impl-planner-agent-instructions.md) |
| 5 | Implementation | `implementer` | [implementer-agent-instructions.md](implementer-agent-instructions.md) |
| 6 | Code review | `code-reviewer` | [code-reviewer-agent-instructions.md](code-reviewer-agent-instructions.md) |
| 7 | Verify | `verifier` | [verifier-agent-instructions.md](verifier-agent-instructions.md) |
| 8 | Pull request | `pr-author` | [pr-author-agent-instructions.md](pr-author-agent-instructions.md) |
| 1–8 | Whole pipeline | `orchestrator` | [orchestrator-agent-instructions.md](orchestrator-agent-instructions.md) |
| Any | Evaluation | `eval-agent` | [eval-agent-instructions.md](eval-agent-instructions.md) (rubrics in [evaluation-framework.md](evaluation-framework.md)) |

---

## Cross-cutting instruction files

These files apply to all agents and must be read by any agent that references them.

| File | Purpose | Read by |
|------|---------|---------|
| [agent-config.md](agent-config.md) | Token budgets, retries, timeouts, circuit breaker, parallel execution map | `orchestrator`, all agents |
| [guardrails.md](guardrails.md) | Input/output validation rules, approval gates, least-privilege tool access | All agents |
| [story-scope.md](story-scope.md) | Per-story paths and isolation for running independent user stories in parallel (R-16) | All agents, `orchestrator` |
| [run-scope.md](run-scope.md) | One folder per end-to-end run: `docs/runs/run-NN/` path map and isolation (R-17) | All agents, `orchestrator` |
| [rules.md](rules.md) | Deterministic reusable rules R-01 through R-17 | All agents |
| [signals.md](signals.md) | Signal catalogue — events/conditions that trigger workflows | `orchestrator`, hooks |
| [workflows.md](workflows.md) | Workflow definitions WF-01 through WF-13 (sequential + parallel routing) | `orchestrator` |
| [evaluation-framework.md](evaluation-framework.md) | Eval metrics, rubrics, scoring thresholds, per-step procedure | `eval-agent`, `orchestrator` |
| [observability.md](observability.md) | Tracing/logging spec, event types, trace ID convention, log format | All agents, hooks |

---

## Schema files

| File | Purpose |
|------|---------|
| [schemas/agent-message.schema.json](schemas/agent-message.schema.json) | JSON Schema for agent-to-agent communication envelope |
