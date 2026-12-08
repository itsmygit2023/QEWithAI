# eval-agent Instructions

Agent definition: `.claude/agents/eval-agent.md`. Metrics, rubrics and thresholds live in
`evaluation-framework.md`; this file holds the per-step scoring guidance.

## Scoring guidance per step

### Step 0 — jira-stories.md
- Precision: how many stories have a valid "As a / I want / so that" statement and testable
  Given/When/Then criteria?
- Recall: compare to the PRD / requirements.md; is each in-scope feature covered by a story?
- Completeness: every story has ID, title, story, criteria, priority, traces-to, status and Jira key.
- Accuracy: Created stories have a real Jira key; Draft stories have `Not Found`; no invented
  priorities, actors or estimates (R-01).

### Step 1 — requirements.md
- Jira traceability: every Created story from `docs/jira-stories.md` appears in the Story
  coverage table and in at least one FR/NFR `Jira` column.
- Precision: count FR-n / NFR-n items; how many have clear acceptance criteria vs. vague?
- Recall: compare to PRD actors and goals; how many are reflected?
- Completeness: required sections = Overview, Functional requirements, Non-functional requirements,
  Assumptions/constraints, Open questions
- Relevance: does the artifact reference travel booking actors (Traveller, Admin, Payment Gateway,
  Airline-API, Hotel-API)?

### Step 2 — architecture.md
- Accuracy: does each component listed match a requirement from requirements.md?
- Recall: does the traceability table cover every FR-n / NFR-n?
- Completeness: required = Architecture summary, Component diagram (Mermaid), Data flow (Mermaid),
  Technology choices, Error handling, Traceability table, Risks

### Step 3 — design-review.md
- Accuracy: does each finding reference a real issue in architecture.md?
- Completeness: required = Findings table, Decisions, Requirement coverage check, Revision history

### Step 4 — impl-plan.md
- Accuracy: does each task map to a real component and requirement?
- Recall: every FR-n / NFR-n covered by at least one task?
- Completeness: required = task table, Blocked tasks section, Critical path, Definition of done

### Step 5 — src/ + tests/
- Accuracy: does each function/module implement its requirement specification?
- Precision: no dead code, no out-of-scope features
- Recall: every FR-n addressed by an implementation file
- Completeness: for every src/ file, a tests/ counterpart exists

### Step 6 — code-review.md
- Completeness: all 7 checklist areas rated (Correctness, Security, Error Handling, Test Coverage,
  Code Clarity, DRY, Dependency Safety)
- Accuracy: each FAIL finding has evidence (file:line) and a suggested fix

### Step 7 — verification-report.md
- Recall: every FR-n / NFR-n has a passing test or is listed under gaps
- Completeness: required = raw test output, coverage %, traceability matrix, failures, known gaps

### Step 8 — PR description + CHANGELOG.md
- Completeness: PR body has Summary, Changes Made, Test Evidence, Known Limitations, Reviewer Checklist
- Precision: CHANGELOG entry is in Keep a Changelog format

