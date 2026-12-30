---
id: 6
type: story
title: "The inputs about several abstractions become enrichments"
parent: epic-code-review-moves
covers: [E02-REQ-01, E02-REQ-02]
invariants: [INV-1, INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [5]
refined: false
hitl: false
risk: high
---

# The inputs about several abstractions become enrichments

## Description

The present file holds 9 lists beside the abstractions, such as chains of methods or types that differ by 1 word. Each list becomes an enrichment about the abstractions that a script picked. In this story, E02-REQ-01 holds for the 9 lists.

## Requirements

- **E02-REQ-01 — Data first:** WHILE the present engine of the code review runs, the code review shall hold its data in the new data structures.
- **E02-REQ-02 — Proof of the data stage:** WHEN the data stage is compared with the stored runs, the code review shall give equal messages and an equal report.
- **REQ-01 — 9 lists:** Each of the 9 lists shall be an enrichment whose target names what the question is about, as records, and what only stands around it shall be an item with its name and place and no record.
- **REQ-02 — Missing abstractions:** WHEN a target names a type or a method that is not judged, the file shall hold it with the review scope `context only`.
- **REQ-03 — No record of the pick:** The file shall hold no record that only says which abstractions were picked together.
- **REQ-04 — Lines:** 1 function shall collect the places of every enrichment for the check that a cited line exists.
- **REQ-05 — 12 commits:** The builder shall land step 13 in the 12 commits 13a to 13l of section 9 of the architecture.
- **REQ-06 — Unequal:** IF a message or a report differs from the stored one or from the new baseline of story 1.5, THEN the change shall not land (INV-1).
- **REQ-07 — Users:** The use of a type by a method shall be the relation `depends` from the method to the type.
- **REQ-08 — Deciding lines:** The deciding lines in `inOutOperations` and `entryBoundaries` shall be items with a place.
- **REQ-09 — List of the change:** `abstractionsOfTheChange` shall leave in 13l with no record in its place, and the merge shall ask the code graph. 13l shall add to `reader-check.mjs` a comparison of the name and the scale of every line of every file of a run, with the list and without it, and shall not land where one differs, because merge and render do not see a lost name.
- **REQ-10 — Cuts:** Each cut of a list shall be said by `leftOut`, except where it can be worked out from the lines of the record.
- **REQ-11 — Truth check:** The truth check of step 13 shall read the enrichments and pass on every stored file, with R7: the text of an item stands in its source at its line.
- **REQ-12 — Time of 13l:** IF the time of 13l is not measured on a large repository, THEN it shall not land.
- **REQ-13 — Critic first:** IF no critic has read the design of step 13, THEN 13a shall not be built.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-2` (Proof before payment), `INV-4` (Old path stays)
- Must not change: the engine, the agents, the wording and the flow of the code review.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01, REQ-01 to REQ-03 | 1 case for each list | 1 enrichment with the ids of all its abstractions | Script tests, at no model cost |
| REQ-04 | 1 cited line in each list, right and wrong | The right one passes and the wrong one is refused | Script tests, at no model cost |
| REQ-05 | The commits | 13a to 13l | Read |
| REQ-07 | 1 method that uses a type | The relation `depends` | Script tests, at no model cost |
| E02-REQ-02, REQ-06 | The stored runs and the baselines | 0 differences in messages and report | The commands of story 1.5, at no model cost |
| REQ-08 | The 2 lists with their deciding lines | Each line an item with a place | Script tests, at no model cost |
| REQ-09, REQ-12 | The stored, planted and fixture runs and a large repository | An equal name and scale for every line, and a measured time | `reader-check.mjs` and a timed run, at no model cost |
| REQ-10, REQ-11 | Each limit of a list and every stored file | `leftOut` at each cut, and 0 false cases | Script tests and the truth check |
| REQ-13 | Before 13a | The read of the critic | Read |

Verify: Done when no list stands beside the abstractions and the commands of story 1.5, with merge and render, show 0 differences.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md, section Requirements
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, sections 3 and 9, step 13
- source — docs/records/decisions.md, D524 (yy)

## Notes

- Decision: 2026-12-28 — REQ-07 comes from story 4: `usedIn` names a method and ends in step 13.
- Decision: 2026-12-28 — the critic has read the design of step 13, so REQ-13 is met and 13a can start in its turn.
- Dropped: 2026-12-28 — the pass is 1 pass in 6 packages (D524 (zz)). Replaced by stories 16 and 18 of this epic, which hold the requirements that still hold.
