---
name: eval
description: Run the eval-agent on one or all SDLC step artifacts and display scores for accuracy, precision, recall, relevance, completeness, and workflow success. Use to audit quality at any point.
disable-model-invocation: true
argument-hint: "[step-number | all] — default: all existing artifacts"
---

# Evaluation Skill

Runs the `eval-agent` on the requested artifact(s) and prints the results.

## Usage

```
/eval            # evaluate all artifacts that currently exist in docs/
/eval 1          # evaluate docs/requirements.md only
/eval 3          # evaluate docs/design-review.md only
/eval all        # same as /eval with no argument
```

## Procedure

1. **Identify artifacts to evaluate:**
   - If `$ARGUMENTS` is a step number (0–8): evaluate that step's artifact only.
   - If `$ARGUMENTS` is `all` or empty: evaluate every artifact that exists.

2. **For each artifact, dispatch `eval-agent`** with:
   - `task_type: "eval"`
   - `input.artifact_paths[0]`: the artifact path
   - `input.artifact_paths[1]`: the reference source (requirements.md for Steps 2–8; docs/jira-stories.md source PRD for Step 0;
     travel-booking-prd.pdf for Step 1)
   - `meta.context_budget_tokens: 6000`
   - `meta.timeout_ms: 300000`

3. **Collect results** from each `eval-agent` invocation.

4. **Print a summary table:**

```
Step | Artifact                      | Accuracy | Precision | Recall | Relevance | Completeness | Overall
1    | docs/requirements.md          | —        | 0.92      | 0.88   | 4         | 0.95         | PASS
2    | docs/architecture.md          | 0.87     | 0.90      | 0.86   | 5         | 0.91         | PASS
3    | docs/design-review.md         | 0.88     | 0.86      | 0.82   | 4         | 0.87         | PASS
4    | docs/impl-plan.md             | 0.92     | 0.91      | 0.93   | 4         | 0.93         | PASS
...
```

5. **Highlight any FAIL** rows in the table with a note of which metric(s) missed threshold.

6. **Write pipeline summary** (if evaluating all steps) to `docs/evals/pipeline-eval-summary.md`
   per `evaluation-framework.md §5`.

## Threshold Reference (from evaluation-framework.md §4)

| Metric | Minimum |
|--------|---------|
| Accuracy | 0.85 |
| Precision | 0.85 |
| Recall | 0.80 |
| Relevance | 3 (integer) |
| Completeness | 0.85 |

## After Evaluation

- If all scores PASS: confirm the pipeline is healthy and no re-runs are needed.
- If any score FAILS: surface the specific gaps and recommend which step to re-run.
  The `/implement` or `/requirements` or `/architecture` skill can re-run the step.
- Never automatically re-run a step; always ask the human first.

Run mode: if a run is active (`--run run-NN` or `CLAUDE_RUN_ID`), follow `instructions/run-scope.md`:
take every artifact path from `pipeline-state.ps1 paths -Run <id>` (plus `-Story <KEY>` in story mode)
and pass `-Run <id>` to every state call.
