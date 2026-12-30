---
id: 2
type: story
title: "The code review runs on the new engine behind a hidden option"
parent: epic-code-review-moves
covers: [E02-REQ-03, E02-REQ-04]
invariants: [INV-1, INV-2, INV-4]
after: [8]
refined: false
hitl: false
risk: high
---

# The code review runs on the new engine behind a hidden option

## Description

This is stage 2 of the move. The code review takes the new engine: the engine files, the other 17 judges, the screen, the refuter, the verifier and the callers. All of it runs only with a hidden option set, so the code review runs on its present path until the switch.

## Requirements

- **E02-REQ-03 — Engine behind an option:** WHERE the hidden option is set, the code review shall run all its judges, the screen, the refuter, the verifier and its callers on the new engine.
- **E02-REQ-04 — Proof of the engine stage:** WHEN the engine stage is compared with the stored runs, the code review shall give equal messages and an equal report.
- **REQ-01 — No option:** IF the option is not set, THEN the code review shall run as before this story.
- **REQ-02 — Callers:** WHERE the hidden option is set, the shape check of the skill `design` shall give equal messages on the new engine.
- **REQ-04 — Old forms end:** WHERE the hidden option is set, the script of each failure shall pick its abstractions, and the reader that turns a review run into abstractions shall not run.
- **REQ-05 — Check files:** WHEN a check of a present judge moves to the new engine, it shall stand in the entry script of its failure, as `analyse-abstractions/<quality>/<failure>/<marker>.mjs` of the skill `review` with its helpers beside it, and a failure with no script shall get its own folder under its quality (D524 (yy)).
- **REQ-06 — End methods:** WHERE the hidden option is set, the loops that reach an I/O call shall be 1 enrichment about each end method, written 1 time.
- **REQ-07 — `code-run/` goes:** The builder shall delete `code-run/`, whose work the writer does since story 13 of this epic.
- **REQ-08 — What is asked:** The 3 rules by which `--from-code-run` leaves records out or keeps them as context shall move to the checks that need them.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-2` (Proof before payment), `INV-4` (Old path stays)
- Must not change: the agents, the wording and the flow of the code review.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-03, E02-REQ-04 | The stored runs, option set | 0 differences in messages and report | Comparison command, at no model cost |
| REQ-01 | The stored runs, no option | 0 differences | The same command |
| REQ-02 | Stored messages of a shape check | 0 differences | The same command |
| REQ-04 | A review with the option | No old walk and no reader of a review run is called | Script test |
| REQ-05 | The folders of the check files | 1 entry script for each failure, and no check of a judge outside it | Read and script tests |
| REQ-06 | The stored loops, and a run with a filter for a method | 1 enrichment for each end method, which names the right changed method | Script tests, at no model cost |
| REQ-07, REQ-08 | The plugin and the stored code runs, option set | No `code-run/`, and equal calls | Search and comparison command, at no model cost |

Verify: Done when a comparison at no model cost shows equal messages and an equal report with the option set, and no difference with no option.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md, section Requirements
- source — docs/records/decisions.md, D524 (yy)

## Notes

- Open question: a session must start more rounds than today on the new engine and may stop too early.
- Open question: a form that none of the 3 test judges holds shows up first in this story.
- Decision: 2026-12-28 — REQ-03, the review of the moved code, moved into story 10 of this epic, so that review is not paid 2 times. The other requirements keep their numbers.
- Decision: 2026-12-28 — story 8 of this epic moves the shipped check files into the skill `review`, so they stand there before this story adds its first check.
- Decision: 2026-12-28 — REQ-06 comes from story 5: the join for each end method belongs to the script of the failure (section 9 of the architecture, step 12).
- Dropped: 2026-12-28 — the pass is 1 pass in 6 packages (D524 (zz)). Replaced by stories 15, 17, 19 and 11 of this epic, which hold the requirements that still hold.
