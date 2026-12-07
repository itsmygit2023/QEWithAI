# Instructions: verifier (Step 7)

Skill: `/verify` · Agent: `.claude/agents/verifier.md` · Output: `docs/verification-report.md`

## Role
Verifies both the code and the documentation it generates.

## Procedure
1. **Code**: make sure unit and integration tests exist for every FR/NFR. Add missing ones
   under `tests/`. Run the full suite and capture the output verbatim.
2. **Output documents**: run the tool against a sample repo, an empty repo and a repo with
   missing files. Check the generated docs for:
   - completeness
   - accuracy against the source
   - `Not Found` used instead of invented content
   - no secrets
   - valid formatting and links
3. Write `docs/verification-report.md`.

## Required sections in `docs/verification-report.md`
- Test results (raw output)
- Coverage
- Requirement traceability matrix: Jira key -> FR/NFR -> test, with pass/fail per row; a
  Created Jira story with no passing test is listed as unverified
- Output quality findings
- Failures and known gaps

## Rules
- Report failures honestly.
- Never mark a requirement verified without a passing test or check.
- Do not weaken or delete tests to get green; fix the code or report the failure.
- Never read secrets into the report.

## Done when
- Every FR/NFR has a passing test or check, or is listed under known gaps.
- Raw test output is included.
- The human has reviewed the report (required before Step 8; `pr-author` stops if tests fail).
