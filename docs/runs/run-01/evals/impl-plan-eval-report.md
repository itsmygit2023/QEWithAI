```json
{
  "step": 4,
  "artifact": "docs/impl-plan.md",
  "agent": "impl-planner",
  "trace_id": "run-travel-booking-20261217",
  "evaluated_at": "2026-12-21T00:00:00Z",
  "scores": {
    "accuracy": 0.94,
    "precision": 0.97,
    "recall": 0.95,
    "relevance": 4,
    "completeness": 1.0,
    "workflow_success": true,
    "latency_ms": null
  },
  "thresholds_met": {
    "accuracy": true,
    "precision": true,
    "recall": true,
    "relevance": true,
    "completeness": true
  },
  "overall": "PASS",
  "not_found_count": "many (Jira keys for NFR-4/5/6 and infrastructure tasks, sizes of Existing tasks, durations)",
  "recommendations": [
    "Non-blocking: T-17 (Auth page) and T-19 (auth route tests) carry only QWAC-9 although they plausibly also cover login (QWAC-10). Add QWAC-10 to both, or leave as is; the coverage table is still consistent.",
    "Non-blocking (carried over): T-27 says 'extract into utils/validation.ts' but that file already exists; reword as 'move validateRegistration/validateLogin into the existing file'.",
    "Non-blocking (carried over): T-32 may duplicate src/backend/tests/airports.test.ts; add 'only missing cases'. State merge order for T-21/T-24/T-30/T-33 where files overlap."
  ]
}
```

# Step 4 Evaluation: docs/impl-plan.md v2.2.0

References: requirements v1.4.0, architecture v1.5.0, design-review v1.4.0 (all human-approved). Previous passing eval was v2.1.0. This re-evaluation focuses on the Jira-traceability refresh. Latency was not supplied (Not Found).

## Score table

| Metric | Score | Threshold | Pass | Evidence |
|---|---|---|---|---|
| Accuracy | 0.94 | 0.90 | Yes | Jira keys now match the live stories in requirements.md (lines 50-58: QWAC-10 is login, QWAC-17 is performance, QWAC-18 is security). Component and requirement mappings are unchanged from the v2.1.0 eval, which spot-checked them against `src/`. |
| Precision | 0.97 | 0.90 | Yes | All 33 task rows trace to a requirement or an explicit DRV/OQ item. T-32 is untraced by design (DRV-09). |
| Recall | 0.95 | 0.90 | Yes | FR-1 to FR-5 and NFR-1 to NFR-6 are all in the coverage table. All 11 Created stories (QWAC-9..19) have at least one task. NFR-1 page-load and NFR-2 HTTPS are disclosed partials (carried over, not padded). |
| Relevance | 4 | 4 | Yes | On-domain: flights, hotels, traveller auth, search, sort/filter, accessibility. |
| Completeness | 1.0 | 0.90 | Yes | Present: R-13 header (agent, version, step, trace), `\| ID \|` task tables with the full column set, `## Blocked tasks`, `## Critical Path`, `## Definition of Done`, Parallel Group Summary, and the FR/NFR, DRV and Jira coverage tables. |
| Workflow success | true | informational | n/a | All thresholds are met. |
| Latency | Not Found | informational | n/a | Not supplied. |

**Overall: PASS.** There are no blocking gaps.

## Jira refresh checks

- **Coverage table equals the task table's Jira cells.** I rebuilt the reverse index from the Jira cells of all task rows and compared it with the table (lines 170-182). All 11 rows match exactly:
  - QWAC-9: T-05, T-11, T-17, T-19, T-27, T-29
  - QWAC-10: T-05, T-27, T-29
  - QWAC-11: T-03, T-06, T-12, T-15, T-20, T-26, T-28, T-31, T-33
  - QWAC-12: T-03, T-07, T-12, T-16, T-20, T-28, T-30
  - QWAC-13: T-13, T-15
  - QWAC-14: T-13, T-16
  - QWAC-15: T-06, T-14, T-15
  - QWAC-16: T-07, T-14, T-16
  - QWAC-17: T-31
  - QWAC-18: T-27, T-29
  - QWAC-19: T-21
- **Every Created story has at least one task.** The line 184 statement "Created stories without a task: none" is true.
- **Old keys removed.** QWAC-1..8 do not appear in any task row, legend or coverage table. The only occurrence is the QWAC-2 mention in the v2.1.0 revision-history row (line 12). The v2.2.0 row (line 11) names the range as history. Both are allowed.
- **Mapping applied correctly.** I checked the spot rows. T-26, T-33 and T-12 follow QWAC-2 to 11. T-30 and T-07 follow QWAC-3 to 12. T-13 and T-15 follow QWAC-4 to 13. The remaining keys follow the stated mapping.
- **Extra keys are justified by task content and requirements.md:**
  - T-05 + QWAC-10: the task covers "Auth routes (register, login)" and NFR-2. Requirements line 50 maps QWAC-10 to login and FR-1.
  - T-27 + QWAC-10 and QWAC-18: it extracts registration and login validation (FR-1, NFR-2). QWAC-18 is "Secure credentials, transport and inputs" (NFR-2), and server-side input validation is part of it.
  - T-29 + QWAC-10 and QWAC-18: it wires auth routes and asserts no `password_hash` in any response (FR-1, NFR-4, NFR-2 area). This fits login and security.
  - T-31 + QWAC-17: it is a timing test for NFR-1, and QWAC-17 is the performance story (requirements line 57).
- **Not Found cells remain legitimate.** They cover NFR-4, NFR-5, NFR-6 and infrastructure rows with no story (requirements OQ-4).
- **Other items.** The Jira legend (line 28) lists keys that match the requirements stories. The "Deferred, not planned" line (line 22) is consistent with the DRV coverage table. The Draft-story notes are gone and no stale caveat remains.

## Structure, dependencies and groups

- Required sections are present. The task tables carry the `| ID |` header. `## Blocked tasks` is at line 91, `## Critical Path` at line 104 and `## Definition of Done` at line 110. The R-13 header is on line 1.
- Dependencies, parallel-group labels (F, G, H, sequential T-24 and T-33), the Blocked table and the critical path are consistent with the v2.1.0 eval. They are acyclic, and I found no label or dependency drift in this version. The orchestrator confirmed only the Jira cells changed in the task rows.
- No invented data. Sizes are given only for Open tasks and durations are Not Found.

## Not Found usage

All `Not Found` markers are legitimate: missing Jira stories for NFR-4, NFR-5, NFR-6 and infrastructure tasks, the coverage extent of Existing tests, durations, and the NFR-2 HTTPS mechanism. None is lazy.

## Blocking gaps

None.
