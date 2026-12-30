---
id: 7
type: story
title: "The code review keeps its findings in the new form"
parent: epic-code-review-moves
covers: [E02-REQ-01, E02-REQ-02]
invariants: [INV-1, INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [6]
refined: false
hitl: false
risk: high
---

# The code review keeps its findings in the new form

## Description

This is the last part of the data stage. The merge and the report read findings and targets in the form of the new engine, in place of a copy of the fields of each abstraction. Some old forms stay for a time, and this story names each one, so that nobody takes a forgotten form for a planned one. In this story, E02-REQ-01 holds for the findings and the file of the prepare step.

## Requirements

- **E02-REQ-01 — Data first:** WHILE the present engine of the code review runs, the code review shall hold its data in the new data structures.
- **E02-REQ-02 — Proof of the data stage:** WHEN the data stage is compared with the stored runs, the code review shall give equal messages and an equal report.
- **REQ-01 — Finding:** The merge, the report and the graders shall read each finding in the form of the new engine.
- **REQ-02 — Target:** The file of the prepare step shall hold the target of each item and no copy of the fields of its abstractions.
- **REQ-03 — Results of scripts:** A result that a script settles with no agent shall be a finding.
- **REQ-04 — No second form:** WHEN the story is done, the code review shall hold no data in an old form that a new one replaces, except for the forms of REQ-05.
- **REQ-05 — What lives on:** The old forms that stay shall be: the made-up ids in the screen files, the old words in the messages, the walks that pick several abstractions, the reader that turns a review run into abstractions, the converter of the stored runs, the file names that begin with `review-`, and `mode` and `target`, which stay in `prepare.json` too.
- **REQ-07 — Skill `design`:** WHEN the 7 scripts of the skill `design` read the file of the prepare step, they shall read the new form.
- **REQ-08 — 3 files:** The run shall keep `review-abstractions.json` with exactly the 7 keys of section 1 of the architecture, `review-enrichments.json` with only enrichments, and `run-facts.json` with the facts of the run, among them `applicationRoots` and the hash of the code graph, until the switch.
- **REQ-09 — Document run:** A document run shall be known by its file `documents.json`.
- **REQ-10 — 8 commits:** The builder shall land step 14 in the 8 commits 14.1 to 14.8 of section 9 of the architecture.
- **REQ-11 — Other places:** A finding shall hold the other places of the same finding in `alsoAt`.
- **REQ-12 — Unchanged code:** A shape run shall recognise unchanged code by the judge file, each file that it names and the ids of the checks, and WHERE the comparison cannot tell, the code shall count as changed.
- **REQ-13 — Paid answers:** `prepare-return.json` shall stay equal, so the paid answers of a run folder in the nested form or a later one count. A run on code of 0.80.2 or earlier shall be reviewed again, and its decisions shall stay.
- **REQ-14 — Folders on disk:** Each folder that a user has on disk, in each form, shall be read or stopped as section 9 of the architecture says, and no decision shall be lost.
- **REQ-15 — Critic first:** IF no critic has read the design of step 14, THEN 14.1 shall not be built.
- **REQ-16 — Stored decisions:** 14.2 and 14.7 shall give for the 194 stored decisions with a lines fingerprint 185 confirmed, 8 with changed code and 1 with no lines.
- **REQ-17 — Union review:** `write-union-review.mjs` shall copy the 3 files of the run.
- **REQ-18 — Every field:** 14.6 shall compare every field of a finding, with nothing taken from the old item.
- **REQ-06 — Unequal:** IF a message or a report differs from the stored one or from the new baseline of story 1.5, THEN the change shall not land (INV-1).

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-2` (Proof before payment), `INV-4` (Old path stays)
- Must not change: the engine, the agents, the wording and the flow of the code review.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01, REQ-01 to REQ-03 | 1 case with a finding of an agent and 1 of a script | Both in the new form | Script tests, at no model cost |
| REQ-07 | The tests of the skill `design` | All pass | Script tests, at no model cost |
| REQ-04, REQ-05 | The scripts of the code review | No old form but those of REQ-05 | Search and read |
| E02-REQ-02, REQ-06 | The stored runs and the baselines | 0 differences in messages and report | The commands of story 1.5, at no model cost |
| REQ-08, REQ-09 | A code run and a document run | The 3 files with only their keys, and each run known for what it is | Script tests, at no model cost |
| REQ-10 | The commits | 14.1 to 14.8 | Read |
| REQ-11, REQ-12, REQ-13 | The stored findings, pairs of shape runs and the stored returns | All fields equal, unchanged code found, and an equal `prepare-return.json` | Comparison commands and script tests, at no model cost |
| REQ-14 | A folder of each kind and form | Read or stopped, with each decision kept | Script tests |
| REQ-15 | Before 14.1 | The read of the critic | Read |
| REQ-16 | The 194 stored decisions | 185 confirmed, 8 changed, 1 with no lines | Script run, at no model cost |
| REQ-17 | 1 union review | The 3 files copied | Script tests |
| REQ-18 | The stored `merge.json` | Every field equal, made from the finding, the call, the records and the enrichments | Comparison through the reader, at no model cost |

Verify: Done when the commands of story 1.5 show 0 differences in the 604 messages, the baseline and the reports, and a search finds no old form but the named ones.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md, section Requirements
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, sections 4 and 9, step 14
- source — docs/records/decisions.md, D524 (yy)

## Notes

- The reader of a review run ends in story 2.2. The walks and the converter end with the switch, in story 2.3. The made-up ids in the screen files and the old words end with the split of each judge, in epic split-judges-by-failure.
- Decision: 2026-12-28 — the critic has read the design of step 14, so REQ-15 is met and 14.1 can start in its turn.
- Dropped: 2026-12-28 — the pass is 1 pass in 6 packages (D524 (zz)). Replaced by stories 14, 18 and 19 of this epic, which hold the requirements that still hold.
