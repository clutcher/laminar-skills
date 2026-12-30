---
id: 4
type: story
title: "The report line on what blocks"
parent: epic-rulings-of-the-write-phase
covers: [E12-REQ-06]
okrs: []
invariants: [INV-1]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: low
---

# The report line on what blocks

## Description

Only a fail of check PF1 blocks (D509, D510), and the report does not say so. Kind of work: script code (builder A).

## Requirements

- **E12-REQ-06 — One line:** The report script shall write in `report.md`, directly under the run line, 1 line that says that a PF1 fail blocks and that every other check informs.
- **E12-REQ-06 — Always:** The report script shall write the line also where the run has no finding and where PF1 was not asked.

## Invariants & Boundaries

- Binding invariants: `INV-1`
- Not covered: no new key in `findings.json` or `results.json`, no mark per finding, and no change of an exit status.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| One line | Given a result with a UP1 finding | Then the report holds the line once, under the run line | Unit test |
| Always | Given a result with no finding | Then the report still holds the line | Unit test |

Verify: Read the script and its test; the test is written and not run (D495), and story 10.1 runs it.

## Notes

- Files: `plugins/laminar/skills/abstraction-review/scripts/render/ReportText.mjs`; test `.claude/skills/run-checklist/tests/abstraction-review/render.test.mjs`.
- The sentence of `reference.md` on the report is story 12.7.
- Dropped: 2026-12-30 — D522 removed the line on what blocks and the key `blocks`, so E12-REQ-06 is void.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-rulings-of-the-write-phase/epic-rulings-of-the-write-phase.md, section Requirements
- source — docs/records/decisions.md, D516, D495
- 2026-12-23 — written in phase 1 for the rulings of D516 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (`render.test.mjs`), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.8 of epic step-engine replaces the code of the report that holds the line on what blocks; the line itself stays. The text above stays as the record of what was written.
- Decision: 2026-12-25 — by D522: no finding of any check blocks and none carries a severity, so E12-REQ-06 is void. The line of the report on what blocks is removed, and the text above stays as the record of what was written.
