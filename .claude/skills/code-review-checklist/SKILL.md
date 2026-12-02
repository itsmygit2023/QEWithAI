---
name: code-review-checklist
description: SDLC Step 6 - structured self code review of the implementation (correctness, security, error handling, tests, clarity, DRY, dependency safety) before the PR.
disable-model-invocation: true
---

# Step 6: Review

1. Delegate to the `code-reviewer` subagent to produce `docs/code-review.md`.
2. Present each FAIL with its proposed fix. Apply fixes (via `/implement` or directly) after
   user approval, then re-run the review until no High findings remain.
3. Commit: `docs: add code review` plus any fix commits.

Checklist areas: Correctness, Security, Error Handling, Test Coverage, Code Clarity,
DRY Principle, Dependency Safety.
