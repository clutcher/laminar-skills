---
id: 5
type: story
title: "The inputs about 1 abstraction become enrichments"
parent: epic-code-review-moves
covers: [E02-REQ-01, E02-REQ-02]
invariants: [INV-1, INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [4]
refined: false
hitl: false
risk: high
---

# The inputs about 1 abstraction become enrichments

## Description

The scripts of the code review prepare inputs for 1 abstraction, such as its slice, its comments or the tests that reach it. Each becomes an enrichment with declared words. In this story, E02-REQ-01 holds for these inputs.

## Requirements

- **E02-REQ-01 — Data first:** WHILE the present engine of the code review runs, the code review shall hold its data in the new data structures.
- **E02-REQ-02 — Proof of the data stage:** WHEN the data stage is compared with the stored runs, the code review shall give equal messages and an equal report.
- **REQ-01 — Enrichments:** Each prepared input about 1 abstraction shall be an enrichment that passes the form check of story 1.7.
- **REQ-02 — Read words only:** A declaration shall hold only words that a reader uses, except for the words that say a limit, without which an empty place says something false, and each key that leaves because no script reads it shall be listed by name.
- **REQ-03 — There and back:** WHEN an input takes the new form, its content shall be equal after the way there and back, without the keys that no script reads and that are listed by name.
- **REQ-04 — Commits:** The builder shall land the 13 parts 12a to 12m of section 9 of the architecture in its order, with 12g and 12h in 1 commit.
- **REQ-06 — Unequal:** IF a message or a report differs from the stored one or from the new baseline of story 1.5, THEN the change shall not land (INV-1).
- **REQ-07 — Trial first:** IF the trial of step 12 has not run on every stored file, or no critic has read the design, THEN 12a shall not be built.
- **REQ-08 — Marks of the changed lines:** The 2 marks of the changed lines shall be the enrichment `signsInTheReviewedLines`, also in a run that has no change.
- **REQ-09 — Empty places:** Each enrichment shall tell apart 4 cases: nobody looked or the finds were thrown away; looked for in full and nothing found; only the patch searched; and something left out, with its name.
- **REQ-10 — Builders say what they cut:** The 5 builders that section 9 of the architecture names shall say what they cut, and no message shall change by it.
- **REQ-11 — Truth checks:** The truth checks of steps 11 and 12 shall read the new file alone and hold their known cases by name, and the faults that no rule sees shall stand listed with the test or comparison that guards each.
- **REQ-12 — Too large:** IF the file would be longer than a text in Node can hold, THEN the writer shall stop before that limit, name the file and the number of items, say to run a part of the change with `--paths` and leave an empty file, before any answer is asked.
- **REQ-13 — Read time:** A test shall read a file of 20,000 items in less than 10 seconds.
- **REQ-14 — Friction before 12f:** UNTIL 12f is landed, `testFriction` shall stand where `reachingTests` stands in `judgeInputs`.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-2` (Proof before payment), `INV-4` (Old path stays)
- Must not change: the engine, the agents, the wording and the flow of the code review.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01, REQ-01, REQ-02 | The 476 stored cases | Every enrichment passes the form check, and a search finds a reader for each word but those of a limit | Script run and search |
| REQ-08, REQ-09 | A run of named files with a mark, and 1 case of each of the 4 meanings | The enrichment, and each case told apart | Script tests, at no model cost |
| REQ-10 | A cut list of each of the 5 builders | The count or the name of what is left out, and equal messages | Script tests and the commands of story 1.5 |
| REQ-11 | The stored files and planted faults | Only the known cases, and the faults that no rule sees are listed | The truth checks |
| REQ-12, REQ-13 | A file at the limit and a file of 20,000 items | The stop with an empty file, and a read in less than 10 seconds | Script tests, at no model cost |
| REQ-02, REQ-03 | The stored inputs | Equal content without the listed keys | Script tests, at no model cost |
| REQ-04, REQ-14 | The commits, and the file before 12f | 12a to 12m, 12g with 12h; the friction beside `reachingTests` | Read and script tests |
| REQ-07 | Before 12a | The result of the trial on every stored file, and the read of the critic | Read |
| E02-REQ-02, REQ-06 | The stored runs and the baselines | 0 differences in messages and report | The commands of story 1.5, at no model cost |

Verify: Done when every enrichment of the 476 cases passes the form check and the commands of story 1.5 show 0 differences.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md, section Requirements
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, sections 3 and 9, step 12
- source — docs/records/decisions.md, D524 (yy)

## Notes

- The lines of a slice become items with a place each. By section 9 of the architecture the whole file grows by 12% over the 476 runs, from 22.1 to 24.8 MB, of which the slices are 14.8 MB.
- Decision: 2026-12-28 — the design of step 12 is reworked after a critic (section 9 of the architecture), and its trial ran on every stored file, as that section says.
- Decision: 2026-12-28 — the 1 enrichment for each end method is the work of the script of the failure, so its requirement stands in story 2.
- Decision: 2026-12-28 — a critic read the design of step 12, so 12a can start after step 10.
- Dropped: 2026-12-28 — the pass is 1 pass in 6 packages (D524 (zz)). Replaced by stories 14, 15 and 16 of this epic, which hold the requirements that still hold.
