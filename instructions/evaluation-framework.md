# Evaluation Framework

Defines metrics, rubrics, scoring thresholds, and procedures for the `eval-agent`.
Every SDLC step artifact is evaluated before the orchestrator advances to the next step.

Reference domain: **Travel Booking Platform** (see `docs/travel-booking-prd.pdf`).

---

## 1. Metrics Catalogue

### 1.1 Accuracy (0.0 – 1.0)
**Definition:** Proportion of claims in the artifact that are correct relative to the input
source (requirements, PRD, source code, test results).

**Formula:** `correct_claims / total_claims`

**What counts as a claim:** any statement of fact, decision, or mapping that can be verified
against an input file. Example: "FR-3 is covered by the SearchController component" is a
claim checkable against `architecture.md` and `requirements.md`.

**Applies to:** Steps 2, 3, 4, 6, 7

---

### 1.2 Precision (0.0 – 1.0)
**Definition:** Proportion of items included in the artifact that are relevant and correct.
Penalises invented content and false positives.

**Formula:** `true_positives / (true_positives + false_positives)`

Where:
- true_positive: correct, relevant item present in the artifact
- false_positive: item present but incorrect or irrelevant (e.g., invented requirement)

**Applies to:** Steps 1, 2, 4, 5, 6

---

### 1.3 Recall (0.0 – 1.0)
**Definition:** Proportion of required items that are present in the artifact. Penalises
omissions.

**Formula:** `true_positives / (true_positives + false_negatives)`

Where:
- false_negative: required item absent from the artifact (e.g., FR-7 not covered)

**Applies to:** Steps 1, 2, 3, 4, 7

---

### 1.4 Relevance (1 – 5, integer)
**Definition:** How well the artifact's content aligns with the domain and step purpose.
Scored holistically by the eval-agent.

| Score | Meaning |
|-------|---------|
| 5 | All content directly addresses the travel booking domain and step goal |
| 4 | Minor tangents; core content is on-domain |
| 3 | Noticeable generic filler or off-domain content |
| 2 | Significant off-domain or vague content |
| 1 | Mostly generic; domain barely addressed |

**Applies to:** All steps.

---

### 1.5 Completeness (0.0 – 1.0)
**Definition:** Proportion of required sections/fields that are present and non-empty
(a `Not Found` entry counts as present but noted).

**Formula:** `present_sections / required_sections`

Required sections are defined per step (see per-agent instructions in `instructions/`).

**Applies to:** All steps.

---

### 1.6 Workflow Success (boolean)
**Definition:** Whether the step completed without manual intervention, circuit-breaker trips,
or escalation.

- `true` → agent completed on first attempt with passing scores
- `false` → required retry, escalation, or manual fix

**Applies to:** All steps. Aggregated as a rate per pipeline run.

---

### 1.7 Latency (milliseconds, integer)
**Definition:** Wall-clock time from AgentMessage.meta.sent_at to output.completed_at.

Reported but not used as a pass/fail gate. Used for trend analysis.

**Applies to:** All steps.

---

## 2. Per-Step Evaluation Rubric

| Step | Artifact | Accuracy | Precision | Recall | Relevance | Completeness |
|------|----------|----------|-----------|--------|-----------|--------------|
| 1 | requirements.md | — | ≥ 0.90 | ≥ 0.85 | ≥ 4 | ≥ 0.90 |
| 2 | architecture.md | ≥ 0.85 | ≥ 0.85 | ≥ 0.85 | ≥ 4 | ≥ 0.90 |
| 3 | design-review.md | ≥ 0.85 | ≥ 0.85 | ≥ 0.80 | ≥ 3 | ≥ 0.85 |
| 4 | impl-plan.md | ≥ 0.90 | ≥ 0.90 | ≥ 0.90 | ≥ 4 | ≥ 0.90 |
| 5 | src/ + tests/ | ≥ 0.90 | ≥ 0.85 | ≥ 0.85 | ≥ 4 | ≥ 0.85 |
| 6 | code-review.md | ≥ 0.85 | ≥ 0.85 | ≥ 0.80 | ≥ 3 | ≥ 0.90 |
| 7 | verification-report.md | ≥ 0.90 | ≥ 0.90 | ≥ 0.90 | ≥ 4 | ≥ 0.90 |
| 8 | PR + CHANGELOG.md | — | ≥ 0.90 | ≥ 0.85 | ≥ 4 | ≥ 0.90 |

Dash (—) = metric not applicable for that step.

---

## 3. Evaluation Procedure (eval-agent)

The orchestrator invokes eval-agent via WF-01 after every STEP_COMPLETE signal.

### Step-by-step:
1. **Load inputs:** Read the step artifact and the reference sources (requirements.md for
   Steps 2–8; PRD for Step 1). Do NOT load unrelated files.
2. **Score each applicable metric** using the rubric in §2 and the definitions in §1.
3. **Check required sections:** Use the per-agent instructions to get the required section list.
   Score completeness as `present / required`.
4. **Check Not Found usage:** Every `Not Found` in the artifact is correct (not invented content).
   Each invented fact that should be `Not Found` lowers accuracy.
5. **Check domain relevance:** Score relevance 1–5 for the whole artifact.
6. **Check traceability (Steps 2, 4, 7):** Every FR-n / NFR-n from requirements.md must appear
   in the artifact's traceability table or be listed as uncovered. Each uncovered requirement
   lowers recall.
7. **Write evaluation report to `docs/evals/step-<n>-eval.md`** with:
   - Score table (one row per metric, with evidence)
   - Pass/fail per threshold
   - Overall result: PASS (all thresholds met) or FAIL (any threshold missed)
   - Specific recommendations if FAIL (fed into WF-05 retry_reason)
8. **Return `output.eval_scores`** in the AgentMessage response.

---

## 4. Score Thresholds Reference

| Metric | Min to pass |
|--------|------------|
| Accuracy | 0.85 (Step-specific overrides in §2) |
| Precision | 0.85 |
| Recall | 0.80 |
| Relevance | 3 (integer) |
| Completeness | 0.85 |
| Workflow Success | Informational only |
| Latency | Informational only |

---

## 5. Aggregated Pipeline Metrics

After Step 8, the eval-agent produces `docs/evals/pipeline-summary.md` with:

| Metric | Value |
|--------|-------|
| Steps completed without retry | n / 8 |
| Workflow success rate | % of steps where workflow_success = true |
| Mean accuracy (Steps 2,3,4,6,7) | average |
| Mean completeness (all steps) | average |
| Total pipeline latency | sum of step latencies |
| Circuit breaker trips | count |
| Approval gate wait time | total human wait time (ms) |

---

## 6. Evaluation Output Schema

The eval-agent writes the following JSON block at the top of each `docs/evals/step-<n>-eval.md`:

```json
{
  "step": 1,
  "artifact": "docs/requirements.md",
  "agent": "requirements-analyst",
  "trace_id": "run-travel-booking-20261204",
  "evaluated_at": "2026-12-04T09:30:00Z",
  "scores": {
    "accuracy": null,
    "precision": 0.92,
    "recall": 0.88,
    "relevance": 4,
    "completeness": 0.95,
    "workflow_success": true,
    "latency_ms": 45000
  },
  "thresholds_met": {
    "precision": true,
    "recall": true,
    "relevance": true,
    "completeness": true
  },
  "overall": "PASS",
  "not_found_count": 2,
  "not_found_items": ["booking cancellation policy", "refund SLA"],
  "recommendations": []
}
```

Null values indicate the metric is not applicable for that step.

---

## 7. Travel Booking Domain Checklist (Relevance Guide)

The eval-agent uses this checklist when scoring relevance for travel booking artifacts:

**Core domain entities to expect:**
- Traveller / Guest (user actor)
- Admin (management actor)
- Airline-API / Flight Search
- Hotel-API / Accommodation Search
- Car Rental (optional in scope)
- Payment Gateway
- Booking (create / modify / cancel)
- Itinerary
- Notifications (email / SMS)
- Reviews & Ratings

**An artifact scoring relevance 4–5 must reference at least 5 of the above entities.**
An artifact scoring 1–2 references fewer than 2 or uses only generic terminology.
