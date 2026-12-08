---
name: impl-plan
description: SDLC Step 4 - break the approved architecture into a prioritised, dependency-ordered task list in docs/impl-plan.md with blocked tasks identified.
disable-model-invocation: true
---

# Step 4: Implementation Planning

Prerequisite: `docs/architecture.md` and `docs/design-review.md` exist.

1. Delegate to the `impl-planner` subagent.
2. Verify: tasks ordered by dependency, a "Blocked tasks" section exists, every FR/NFR is
   covered by a task.
3. Review the plan with the user and adjust priorities.
4. Commit: `docs: add implementation plan`.
