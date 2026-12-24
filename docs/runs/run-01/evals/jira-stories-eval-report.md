```json
{
  "step": 0,
  "artifact": "docs/jira-stories.md",
  "agent": "jira-story-writer",
  "trace_id": "run-travel-booking-20261217",
  "evaluated_at": "2026-12-21T00:00:00Z",
  "retry": 1,
  "scores": {
    "accuracy": 0.93,
    "precision": 0.95,
    "recall": 0.86,
    "relevance": 4,
    "completeness": 1.0,
    "workflow_success": false,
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
  "not_found_count": 8,
  "not_found_items": [
    "Estimates (all stories)",
    "Priority for S-9, S-10, S-11 (NFR; source states none)",
    "Jira key / stories for NFR-4",
    "Jira key / stories for NFR-5",
    "Jira key / stories for NFR-6"
  ],
  "recommendations": [
    "Step 1 follow-up (not a Step 0 defect): docs/requirements.md v1.3.0 is stale. It still maps QWAC-1..8 and lists S-2, S-9, S-10 as Draft, while jira-stories.md shows S-1..S-11 Created as QWAC-9..19. Re-run Step 1 so FR/NFR Jira columns, Story Coverage and OQ-7 match.",
    "Optional: S-4 AC could add the FR-3 'invalid dates return HTTP 400' case.",
    "Optional: add a one-line pointer in the Traceability note quoting OQ-4 verbatim, so the waiver can be audited from this file alone."
  ]
}
```

# Step 0 Eval Report: docs/jira-stories.md (retry 1)

Reference: docs/requirements.md v1.3.0. Rubric: evaluation-framework.md section 4 defaults (Step 0 has no row in section 2).

## Scores

| Metric | Score | Threshold | Result | Evidence |
|---|---|---|---|---|
| Accuracy | 0.93 | 0.85 | PASS | Header now cites v1.3.0 (line 4). Priorities P0/P1 match requirements FR-1..5. NFR priorities and estimates are `Not Found`, with nothing invented. Created stories carry keys QWAC-9..19 (line 6). I did not query Jira, so the keys are unverified. Deduction: requirements.md still lists the old keys QWAC-1..8, which conflicts with this file. |
| Precision | 0.95 | 0.85 | PASS | All 11 stories use "As a / I want / so that" and Given/When/Then criteria. No out-of-scope or invented stories. Minor: S-2 third AC (logged-out search) is arguably a separate concern. |
| Recall | 0.86 (strict floor) | 0.80 | PASS | See analysis below. |
| Relevance | 4 | 3 | PASS | Covers traveller, flight search, hotel search, auth and sorting/filtering. Out-of-scope entities (payment, My Trips, admin, notifications, reviews) are explicitly excluded, so fewer than 5 checklist entities appear. |
| Completeness | 1.0 | 0.85 | PASS | Every story has ID, title, story, criteria, priority, traces-to, status and Jira key. Traceability section is present. |
| Workflow success | false | informational | n/a | This is a retry. |

## Recall analysis (the gap you asked me to judge)

Requirements in scope: FR-1..5 and NFR-1..6, which is 11 items.
- FR-1..5 and NFR-1..3 (8 items) are covered by S-1..S-11, and the Traceability table matches the per-story "Traces to" fields.
- NFR-4, NFR-5 and NFR-6 (3 items) have no stories. The artifact now lists them in the table as "None" and gives the reason.

I checked the cited basis. requirements.md line 102 (OQ-4) reads: "Resolved (2026-12-10): confirmed as product requirements. Jira column remains Not Found — no new Jira stories requested." The NFR-4..6 rows (lines 70-72) show Jira = Not Found. The claim is accurate and traceable to a human decision.

Judgment: this closes the gap. The omission was a documented human scope decision, so it is no longer a silent omission. It is a visible, justified exception. NFR-4..6 are also cross-cutting constraints (secrets hygiene, graceful errors, `Not Found` discipline) rather than user-facing features.

Conservative scoring: I gave the three waived items half credit, so recall is (8 + 1.5) / 11 = 0.86. That passes the 0.80 threshold even without treating the waiver as removing them from the required set. If the waiver is honoured fully, recall is 1.0.

Residual risk: the waiver says "no new Jira stories requested", which is narrower than "no story coverage needed". A strict reader could still want the three NFRs drafted. That is a human policy call, not an artifact defect.

## Not Found checks

All uses are legitimate. Estimates and NFR priorities are not in the source. NFR-4..6 Jira keys are Not Found because no stories exist.

## Overall: PASS

All thresholds met. The one real defect is cross-artifact (the stale requirements.md, see recommendations) and sits in Step 1, not in this artifact.
