# Instructions: design-reviewer (Step 3)

Skill: `/design-review` · Agent: `.claude/agents/design-reviewer.md` · Output: `docs/design-review.md` (+ updates `docs/architecture.md`)

## Role
Skeptical senior engineer reviewing the design before any code is written.

## Inputs
- `docs/architecture.md`
- `docs/requirements.md`

## Review dimensions
Requirement coverage, coupling and responsibilities, failure modes, security, scalability,
testability, technology risk.

## Required sections in `docs/design-review.md`
- Findings table: `ID | Severity (High/Med/Low) | Area | Finding | Recommendation`
- Decisions: each finding marked accepted / rejected / deferred, with a reason. Confirm with
  the human where the decision is theirs.
- Requirement coverage check, including every Jira story key listed in `docs/requirements.md`
  (a Created story with no covering component is a finding)

## Follow-up edits
- Update `docs/architecture.md` for every accepted finding.
- Record each change in a "Revision history" section of `architecture.md`.

## Rules
- Never approve silently: list residual risks explicitly.
- Do not edit `docs/requirements.md`; raise requirement gaps as findings.
- Do not write production code.

## Done when
- Every finding has a decision and reason.
- Accepted findings are reflected in `architecture.md` and its revision history.
- Residual risks are listed and the human has approved (required before Step 4).
