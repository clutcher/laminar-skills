---
id: 13
type: story
title: "The held-out items and the case files of the 4 judges in the new form"
parent: epic-generic-judges
covers: [E03-REQ-13, E03-REQ-14]
okrs: []
invariants: [INV-5, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The held-out items and the case files of the 4 judges in the new form

## Description

The case files of `judges/` keep UP1, IM1 and IM2 in the new line form with their held-out files and drop WM1 and CF1; the expected lines of PF1 stay in the case folders. Each judge keeps hand-written held-out items that no tuning reads.

## Requirements

- **E03-REQ-13 — Held-out items:** Each judge shall have hand-written held-out items from its start, and no body shall be tuned on them.
- **E03-REQ-14 — Case files:** Each judge shall have case files that list its planted failures and its simple forms, written and not run.

## Invariants & Boundaries

- Binding invariants: `INV-5`, `INV-7`
- Must not change: the eval cases of the code review judges, which stay held out for the judge split (D335, D465).
- Fixed by a ruling: held-out items from the start of each judge, read on Haiku against their expected lines in phase 2 (D498, FR26).
- Fixed by the architecture: `evals/abstraction-review/judges/up1*.md`, `im1*.md` and `im2*.md` are slimmed to the new line form; the lines name the abstraction id of the frozen file where it exists (AD-24).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-13 | The held-out file of each judge | It exists and the bodies quote none of its items | Read |
| E03-REQ-14 | The case files of the 3 judges | Each lists its planted failures and simple forms in the new line form; no WM1 or CF1 file stands | Read |

Verify: Read the case files and held-out files against the lines of the case folders; the builder runs no eval (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-generic-judges/epic-generic-judges.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-24
- source — docs/records/decisions.md, D335, D498, D501

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 11b63276.
- Run owed in phase 2: story 10.17 (3 runs of the judges on the frozen files; the held-out lines gate all 3 runs), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - grade-document reads the Type and Rule fields and multi-range Lines (7.28)
  - vocabulary rows: expected, forbidden, case line, invented name, judge case file, held-out read
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.11 of epic step-engine replaces the case lines of the 4 judges. The text above stays as the record of what was written.
- Dropped: 2026-12-30 — D519 and D520 replaced the 4 judges with checks on the step engine, so their case lines and held-out items are replaced; story 13.11 of epic step-engine holds the work.
