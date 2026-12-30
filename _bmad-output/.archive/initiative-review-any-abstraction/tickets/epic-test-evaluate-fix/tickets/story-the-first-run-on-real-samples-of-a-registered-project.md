---
id: 25
type: story
title: "The findings on a real design document, read 1 by 1"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-58]
okrs: []
invariants: [INV-1, INV-2, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [15]
refined: true
hitl: true
risk: high
---

# The findings on a real design document, read 1 by 1

## Description

The review runs early, for causes and never for tuning, on a real design document of a registered project, which mixes text with tables, diagrams, schemas and code. The maintainer sees the findings 1 by 1 and a few at a time, each with its reason and its source lines, comments only on those that they choose and stops when they like. So the talk is on what the review found and why. The tree of what was read, `found.md`, stands beside it, so a finding that rests on a wrong reading is seen as that.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-58 — Findings read 1 by 1:** WHEN the extraction has passed its first paid measure, the review shall run early on 1 real design document of a registered project, to look for causes and never to tune on it (D524 t); the maintainer shall see its findings 1 by 1 and a few at a time, each with its reason and its source lines, shall comment only on the findings that they choose and shall stop when they like, and everything of the run shall stay in the project folder, with no name of the project in a tracked file.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-12`
- The samples, the run folders, `found.md`, the comments and the notes stay in the project folder under `.workspace/projects/` (`.claude/rules/projects.md`). A tracked file keeps only defect classes and which rules held.
- A miss that the comments show is fixed at its cause in the files of epic extraction-by-scripts, with a test or an eval line in an invented domain.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-58 | A real design document of a registered project | Each finding that the maintainer chose to read was shown alone with its reason and its lines, and their comments are kept | Read |
| E09-REQ-12 | The run | The estimate before and the measured cost after are written | Read |

Verify: Done when the run is made on the go of the person who runs the session, the comments of the maintainer on the findings that they chose stand in the project folder, and each finding that they call wrong is fixed at its cause or stands in the backlog.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, sections 5 and 7: the questions on names, and that no question was measured on documents
- source — docs/records/decisions.md, D523

## Notes

- Paid runs: yes, the extraction and the checks of each sample; `outline` and `plan` print the calls and dollars first.
- Measured: 2026-12-25 — PF1, UP1 and IM2 on 5 real documents gave 76 results: 4 useful, 10 arguable, 62 useless. With the later changes, computed in part from stored answers, 38 are left: 7 useful, 10 arguable, 21 useless; IM1 gave 0 useful. Open: the comments of the maintainer on each `found.md` are not recorded, and the misses are not all fixed or filed. Source: .workspace/reports/2026-12-25-real-documents-causes.md and 2026-12-25-misses-in-real-documents.md.
- Decision: 2026-12-25 — the order turns round: the maintainer reads the findings 1 by 1 and no longer comments on `found.md` before any finding is read. The run waits for the code cases and the generic lists (D521 m).
- Known limit: this order does not show what the review misses. The planted lines of the eval documents show that (story 10.17).
- The runs measured above are earlier ones on 5 documents and do not meet this story.
- Open question: whether the report keeps its own form (D522) or takes the template of the report of the code review. The maintainer sees the report here for the first time finding by finding, so the answer is asked here.
- 2026-12-26: the record names each finding as useful, arguable or useless, and the wrong findings of each document are listed. The place of this run before the generic lists is open: D521 (m) orders the documents after them.
- Decision: 2026-12-26 — D524 (t): 1 real design document is read early to look for causes and never to tune on it. The older notes that put this run after the code cases and the generic lists are history. The run needs its own go.
- 2026-12-26: this paid step falls under the 1 limit of $25 for release 1 (E09-REQ-106) and needs no go of its own; it states its estimate before and its cost after.
- 2026-12-26: the maintainer looks at the findings on the real document.
- 2026-12-30 — Dropped: moved to epic-most-findings-of-a-document-are-right/story 7.11, by D526 (a).
