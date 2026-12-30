---
id: 4
type: story
title: "The small evals run on the engine and the user gives the go"
parent: epic-engine-is-ready
covers: [E01-REQ-02, E01-REQ-07, E01-REQ-10]
invariants: [INV-3, INV-5]
after: [12]
refined: false
hitl: true
risk: medium
---

# The small evals run on the engine and the user gives the go

## Description

3 small evals show whether the new engine runs before the code review moves onto it: the 12 documents, about 10 code cases through the 3 test judges with the second look, and the name of a skill with its content from input to report. They show that the way works. No count of findings is a bar, because counts change between runs by themselves. Then the user says whether the engine is ready.

## Requirements

- **REQ-01 — Documents:** WHEN the 12 documents run on the new engine, each call shall be answered or named as not checked.
- **REQ-02 — Code cases:** WHEN about 10 code cases run through the test judges with the second look on the new engine, each call shall be answered or named as not checked.
- **REQ-03 — Name of a skill:** WHEN a `SKILL.md` is given as the input, the new engine shall give a report. The inputs shall include a skill whose name is its only heading.
- **REQ-04 — Cost:** The session shall state the estimate before each of the 3 runs, about $2.86 for the documents, about $1.15 for the code cases and cents for the skill, get the go and record the measured cost.
- **REQ-05 — Gate:** IF the user has not given the go, THEN no story of epic code-review-moves shall start.

## Invariants & Boundaries

- Binding invariants: `INV-3` (Paid runs within limits), `INV-5` (No client words)
- Must not change: an eval line or a grader. The full code eval suite does not run here.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | The runs | No call with neither an answer nor a reason | Read of the run folders |
| REQ-03 | Invented `SKILL.md` files, 1 of them with its name as its only heading | A report that names each skill | Read |
| REQ-04 | Each run | Estimate, go and measured cost | Session record |
| REQ-05 | The go | The go of the user stands in the notes of this story | Read |

Verify: Done when the 3 small evals ran with every call answered or named as not checked, their cost stands beside the estimate, and the go of the user is recorded.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-engine-is-ready/epic-engine-is-ready.md, section Requirements
- source — docs/records/decisions.md, D524 (yy)

## Notes

- About 10 code cases are the 1 exception to the rule that no paid run on code cases stands between the changes (D524 (yy)).
- Decision: 2026-12-28 — the scripts of the story are in progress since that day, on the branch write/small-evals-joined. No paid run has started and the go is open. Story 3 of this epic comes before the paid runs.
- Decision: 2026-12-28 — the scripts are landed as 393d995d with 3 fixups. The 10 code cases, the 3 invented skills and the 12 documents start by the commands of section 12 of the skill `run-eval`. A review before the paid runs found faults that would have lost paid answers, and they are repaired.
- Estimate from the dry run of 2026-12-28: the code cases $0.643 for the judges and $0.447 on average for the second look, at most $3.574; the skills about $0.04; the documents about $2.86. The skill whose name is its only heading, of REQ-03, is a fixture too.
- Decision: 2026-12-28 — story 3 of this epic is dropped, so this story follows story 12 and its paid runs wait for no review (D524 (yy)).
- Decision: 2026-12-28 — REQ-05: the user gave the go for the epic code-review-moves, in the ruling that the move continues without the review of laminar.
- Decision: 2026-12-28 — the first code case is run now, within the price that the user agreed to. The story stays open until its 3 evals are read, each with its measured cost.
- Decision: 2026-12-28 — the story is done: the 3 small evals ran and each requirement is met.

### Evidence, checked 2026-12-28 on the tree of a25b866e

The runs of 2026-12-28 were read by 1 reader, and this check opened no run folder.

- REQ-01: 12 of 12 documents finished. 3 results are not judged, each for a missing answer that the report names.
- REQ-02: 10 of 10 code cases finished, with 0 calls that have no answer. The lines that the 3 test judges can find were found: the looped I/O in Go and in the framework query, the late fee fragments, the retry fields of OutgoingShipment, the carrier fields of Shipment, and TideReadings. The 3 clean cases gave 0 findings. 3 findings stand on lines that no case lists. The second look asked the refuter 8 times and the verifier 1 time, and the verifier rejected 1 finding with a fact.
- REQ-03: 3 of 3 invented skills, with 0 calls that have no answer. The clean one gave 0 findings, the one with a misleading name was found by its name, and the one whose name is its only heading got its stray step.
- REQ-04: documents $2.82 measured against an estimate of $2.86; code cases $0.966 measured against $0.643 for the judges and $0.447 on average for the second look, about $1.15 agreed; skills $0.069 measured against about $0.04.
- REQ-05: the go of the user stands in the notes above, given before these runs.
- Observation on the documents, no requirement of this story: 78 findings against 105 in the stored runs of 2026-12-26. On the 11 documents with the same scope, 27 results went from a finding to a pass and 13 the other way. In 19 of the 27 the question was the same by its hash and the model answered otherwise, and in 8 the reading of the document gave another question. No result differs where question and answer are equal. So the counts of 1 run are no measure of quality.
