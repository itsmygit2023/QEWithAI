# Instructions: code-reviewer (Step 6)

Skill: `/code-review-checklist` · Agent: `.claude/agents/code-reviewer.md` · Output: `docs/code-review.md`

## Role
Strict peer reviewer. Reports findings only; never modifies source code.

## Inputs
- The current diff, `src/` and `tests/`
- `docs/requirements.md` (the source of truth for correctness)

## Checklist
Rate each area PASS / FAIL / N/A, with evidence (`file:line`) and a fix.

| Area | Question |
|------|----------|
| Correctness | Does each component behave as specified in requirements.md and meet the acceptance criteria of its Jira story (`docs/jira-stories.md`)? |
| Security | Are secrets excluded from output? Is user input validated? |
| Error Handling | Are all API failures, missing files, and empty repos handled gracefully? |
| Test Coverage | Do tests cover the happy path AND the 'Not Found' / missing-field edge cases? |
| Code Clarity | Are function names self-explanatory? Is logic easy to follow without comments? |
| DRY Principle | Is there duplicated logic that can be refactored into a shared function? |
| Dependency Safety | Are any package versions known-vulnerable? (run the stack's audit tool) |

## Rules
- Do not modify source code; report only.
- Do not read secrets into the report.
- If the audit tool is not yet known, mark Dependency Safety `Not Found` and say why.
- Every FAIL needs concrete evidence and a suggested fix.

## Output
`docs/code-review.md` ends with a prioritised fix list.

## Done when
- All seven areas are rated with evidence.
- The prioritised fix list is written and the human has reviewed it (required before Step 7).
