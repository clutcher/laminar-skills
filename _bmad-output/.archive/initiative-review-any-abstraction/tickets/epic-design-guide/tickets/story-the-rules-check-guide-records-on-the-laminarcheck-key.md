---
id: 7
type: story
title: "The rules check guide-records on the laminarCheck key"
parent: epic-design-guide
covers: [E07-REQ-08]
okrs: []
invariants: [INV-7, INV-8]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: ["7.20", 6]
refined: true
hitl: false
risk: medium
---

# The rules check guide-records on the laminarCheck key

## Description

The rules check `guide-records` of the checklist reads the `laminarCheck` keys with the reader of the plan and reports a declaration whose guide sentence is not in the guide, a check id in the guide that no judge declares, and a label that differs, with a fixture per report.

## Requirements

- **E07-REQ-08 — Check of the checklist:** The rules check `guide-records` shall read the `laminarCheck` keys with the reader of the plan and report a declaration whose guide sentence is not in the guide, a check id in the guide that no judge declares, and a label that differs.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-8`
- Must not change: the other rules checks of the checklist.
- Fixed by a ruling: the commit gate hashes the key (D501); the check reads the declarations with the same reader as the plan (AD-16).
- Fixed by the architecture: the rules check and its tests in `.claude/skills/run-checklist/`, slimmed from the records reader.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-08 | 3 fixtures | Each report is raised by its fixture | Read of the tests |

Verify: Read the check and its tests against AD-16; the builder runs no checklist (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-design-guide/epic-design-guide.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-16
- source — docs/records/decisions.md, D501, D509

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e44d7caf.
- Run owed in phase 2: story 10.1 (guide-records check and its tests), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - new settings key bodyForm.guideChecksFile
  - classes guide-check-section-missing, guide-question-missing, guide-sentence-missing, guide-source-label-wrong, guide-check-id-unknown
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.7 of epic step-engine replaces the rules check `guide-records` on the key `laminarCheck`. The text above stays as the record of what was written.
- Dropped: 2026-12-24 — story 13.7 of epic step-engine replaces the whole result of this story (D519), so nothing of it is left to review.
