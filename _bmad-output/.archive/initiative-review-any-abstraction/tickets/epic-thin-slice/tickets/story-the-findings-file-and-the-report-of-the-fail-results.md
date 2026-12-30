---
id: 27
type: story
title: "The findings file and the report of the fail results"
parent: epic-thin-slice
covers: [E01-REQ-13]
okrs: []
invariants: [INV-5, INV-6]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [26]
refined: true
hitl: false
risk: medium
---

# The findings file and the report of the fail results

## Description

The render of the review reads the results file and writes `findings.json` for a process and `report.md` for a reader, from the fail results, the decided findings, the pairs left out by a narrowing and the checks not asked.

## Requirements

- **E01-REQ-13 — Findings file and report:** The findings file shall name for each fail result its failure, abstraction, place, check id and why, and hold no field for a fix; the report shall print the fail results, the decided findings, the pairs left out by a narrowing and the checks not asked (INV-5, INV-6).

## Invariants & Boundaries

- Binding invariants: `INV-5`, `INV-6`
- Must not change: the render of the code review.
- Fixed by a ruling: a finding is a fail result with its failure, abstraction, place, check id and why, and no field for a fix (D427, D431, D501); the result of the review is the raw results of the judges (FR17).
- Fixed by the architecture: `render/ReviewResult` and `ReportText` are slimmed, `ItemPaths` becomes `AbstractionPaths`, `RenderStop` and `SettledFindings` are kept; the results step writes the 3 output files, and there is no command `render`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-13 | The findings file | Each finding names failure, abstraction, place, check id and why and has no field for a fix | Read |
| E01-REQ-13 | The report | It prints the fail results, the decided section, the left-out pairs and `checksNotAsked` | Read |

Verify: Read the render scripts and their tests against AD-12 and the section The findings file a caller reads; the builder runs no test (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-12, AD-14
- source — docs/records/decisions.md, D427, D431, D501

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 (tests, fake run) and story 10.2 (laminar review), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - CHECK for review: 'only PF1 blocks alone' (D509) is not visible in the report form
  - LaterCommands renderReviewResult import and the render command are removed (6.4)
  - grade-document ITEM_PATH_SEPARATOR to ABSTRACTION_PATH_SEPARATOR (7.28)
  - vocabulary rows AbstractionPaths, abstractionPath, settleFailResults, countPassResults, writeFindingsAndReport, checksNotAsked, droppedBySpanCheck
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.8 of epic step-engine replaces the findings file and the report. The text above stays as the record of what was written.
- Dropped: 2026-12-24 — story 13.8 of epic step-engine replaces the whole result of this story (D519), so nothing of it is left to review.
