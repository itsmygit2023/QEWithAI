# Instructions

Project-wide instruction documents that the SDLC agents and skills should follow, e.g. coding
conventions, documentation style, review rules, or prompt guidelines.

- One topic per file, named in kebab-case (e.g. `coding-standards.md`).
- Instructions must not contradict `../CLAUDE.md`; if they do, `CLAUDE.md` wins.
- Never put secrets (`.env` values, keys, tokens, credentials) in these files.
- Missing information is written as the literal string `Not Found`, never invented.

## Per-agent instructions

One file per subagent, in pipeline order. Each mirrors its definition in `../.claude/agents/`.

| # | Step | Agent | Instructions |
|---|------|-------|--------------|
| 1 | Requirements | `requirements-analyst` | [requirements-analyst-agent-instructions.md](requirements-analyst-agent-instructions.md) |
| 2 | Architecture | `architect` | [architect-agent-instructions.md](architect-agent-instructions.md) |
| 3 | Design review | `design-reviewer` | [design-reviewer-agent-instructions.md](design-reviewer-agent-instructions.md) |
| 4 | Implementation plan | `impl-planner` | [impl-planner-agent-instructions.md](impl-planner-agent-instructions.md) |
| 5 | Implementation | `implementer` | [implementer-agent-instructions.md](implementer-agent-instructions.md) |
| 6 | Code review | `code-reviewer` | [code-reviewer-agent-instructions.md](code-reviewer-agent-instructions.md) |
| 7 | Verify | `verifier` | [verifier-agent-instructions.md](verifier-agent-instructions.md) |
| 8 | Pull request | `pr-author` | [pr-author-agent-instructions.md](pr-author-agent-instructions.md) |
| 1-8 | Whole pipeline | `orchestrator` | [orchestrator-agent-instructions.md](orchestrator-agent-instructions.md) |
