---
id: 4
type: story
title: "The code review keeps each change in a record of its own"
parent: epic-code-review-moves
covers: [E02-REQ-01, E02-REQ-02]
invariants: [INV-1, INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [1]
refined: false
hitl: false
risk: high
---

# The code review keeps each change in a record of its own

## Description

The code review reads what a change did to an abstraction from several fields of the abstraction. These fields go into the record of the change that the engine has since story 1.6. In this story, E02-REQ-01 holds for the change.

## Requirements

- **E02-REQ-01 — Data first:** WHILE the present engine of the code review runs, the code review shall hold its data in the new data structures.
- **E02-REQ-02 — Proof of the data stage:** WHEN the data stage is compared with the stored runs, the code review shall give equal messages and an equal report.
- **REQ-01 — Record:** WHERE the file has the key `changes`, each judged abstraction shall have 1 record of its change and a context abstraction none, and no abstraction shall hold a field of it.
- **REQ-02 — Kind and side:** WHEN only the internals or the boundary of an abstraction changed, the record shall hold the kind `internals modified` or `boundary modified`.
- **REQ-03 — Old words:** The reader shall make the old words of a change from its record, and the message writer shall not change.
- **REQ-06 — Only used:** WHEN changed code uses an abstraction that did not change itself, the record shall say so with a mark of its own and no kind of change for it.
- **REQ-04 — No new question:** The story shall add no question about the change.
- **REQ-05 — Unequal:** IF a message or a report differs from the stored one or from the new baseline of story 1.5, THEN the change shall not land (INV-1).
- **REQ-08 — 4 commits:** The builder shall land step 11 in the 4 commits 11a to 11d of section 9 of the architecture.
- **REQ-09 — Removed:** The record of a removed abstraction shall have a place with its file and no lines.
- **REQ-10 — Comments only:** WHEN only the comments of an abstraction changed, its record shall not say that changed code only uses it.
- **REQ-11 — Planted cases:** The tests shall hold 1 planted case for each kind of change, and 1 for a group of fields whose fields changed differently.
- **REQ-13 — Which runs:** A run of named files and a document run shall have no `changes`, and a run on a change of the source or on a shape of the skill `design` shall have them.
- **REQ-14 — Judged whole:** WHEN a file is judged whole and no line in it changed, the kind of its change shall be `unchanged`.
- **REQ-12 — Trial first:** IF the trial of step 11 has not run on every stored file, or no critic has read the design, THEN 11a shall not be built.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-2` (Proof before payment), `INV-4` (Old path stays)
- Must not change: the engine, the agents, the wording and the flow of the code review.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01, REQ-01, REQ-02, REQ-06, REQ-09 to REQ-11 | 1 planted case for each kind of change, 1 abstraction that is only used, 1 removed one, 1 with only its comments changed and 1 group of fields | 1 record with its kind or its mark, a removed one with no lines | Script tests, at no model cost |
| REQ-08 | The commits | 11a to 11d | Read |
| REQ-13, REQ-14 | A run of named files, a document run, a shape run and a file judged whole with no changed line | No `changes`, `changes`, and the kind `unchanged` | Script tests, at no model cost |
| REQ-12 | Before 11a | The result of the trial on every stored file, and the read of the critic | Read |
| REQ-03, REQ-04 | The stored messages | The old words, and no new question | The commands of story 1.5 |
| E02-REQ-02, REQ-05 | The stored runs and the baselines | 0 differences in messages and report | The commands of story 1.5, at no model cost |

Verify: Done when the commands of story 1.5 show 0 differences and no abstraction in the file holds a field of its change.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md, section Requirements
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, sections 2 and 9, step 11
- source — docs/records/decisions.md, D524 (yy)

## Notes

- Decision: 2026-12-28 — the design of step 11 is reworked after a critic (section 9 of the architecture), and its trial ran on every stored file, as that section says.
- Decision: 2026-12-28 — the 2 marks of the changed lines are no part of the change; they are an enrichment of step 12, in story 5.
- Decision: 2026-12-28 — the relation for the use of an abstraction by a changed one, `usedIn`, is step 13, so its requirement stands in story 6.
- Decision: 2026-12-28 — a critic read the design of step 11, so 11a can start after step 10.
- Dropped: 2026-12-28 — the pass is 1 pass in 6 packages (D524 (zz)). Replaced by story 15 of this epic, which hold the requirements that still hold.
