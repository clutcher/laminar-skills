---
id: 13
type: story
title: "The engine reads the file of the code review"
parent: epic-code-review-moves
covers: []
invariants: [INV-1, INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [7]
refined: false
hitl: false
risk: high
---

# The engine reads the file of the code review

## Description

The writer of the file does the work that `code-run/` does today, and the engine reads the same file as the present judges, so it needs no converter. This is step 14b of section 9 of the architecture.

## Requirements

- **REQ-01 — 1 file:** 1 file shall serve the present judges and the engine.
- **REQ-02 — Equal to `code-run/`:** WHEN the engine reads the file, its calls, results and report shall be equal to those from `code-run/` on every stored code run, and its plan and first calls on every suite run.
- **REQ-03 — Present judges:** The present judges shall give equal messages and an equal report.
- **REQ-04 — 1 place:** The code shall move from `code-run/` into the writer, and no fact shall be worked out in 2 places.
- **REQ-05 — Left out:** `--from-code-run` shall leave records out, or keep them as context, only by the 3 rules that step 14b names.
- **REQ-06 — Calls:** The writer shall make the relation `calls` from the enrichment of the loops and not from `prepare.json`, with a filter only from the loops of the methods that the filter keeps, and a test shall hold the 3 filter cases.
- **REQ-07 — 7 parts:** The builder shall land the step in the order 14b-2, 14b-1, 14b-3, 14b-5, 14b-6, 14b-4 and 14b-7, each with its own comparison.
- **REQ-08 — Unequal:** IF a call, a result or a message is unequal, THEN the change shall not land (INV-1).
- **REQ-09 — Critic first:** IF no critic has read the step, THEN its first part shall not be built.
- **REQ-10 — Records of the proof:** The proof shall choose the records and their order by the facts of the file and the 3 rules, and never by the list of `code-run/`.
- **REQ-11 — Suite:** The suite runs of the proof shall be prepared with no filter by judge.
- **REQ-12 — Name of a file:** The repair of the wrong name in `CodeTree.mjs` shall be a commit of its own in 14b-2, before the move, and the only change of calls, 4 calls in 2 runs.
- **REQ-13 — Folder in a system:** A folder directly in a system shall have no link to it, as a known difference until after the switch.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-2` (Proof before payment), `INV-4` (Old path stays)

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | Every stored code run and every suite run | Equal calls, results and reports, and an equal plan and equal first calls | Comparison commands, at no model cost |
| REQ-03, REQ-08 | The stored runs | Equal messages and report | The commands of story 1.5, at no model cost |
| REQ-04, REQ-05 | The writer, `code-run/` and the engine | Each fact worked out in 1 place, and only the 3 rules | Search, read and script tests |
| REQ-06 | The stored loops and the 3 planted filter cases | The relations of the kept methods, equal to those of today | Script tests, at no model cost |
| REQ-07 | The commits | The 7 parts in their order, each with its comparison | Read |
| REQ-09 | Before 14b-1 | The read of the critic | Read |
| REQ-10 to REQ-12 | The stored code runs and the suite runs prepared again | Equal records, order and calls; the 4 repaired calls named | Comparison commands, at no model cost |
| REQ-13 | A folder directly in a system | No enclosing id | Script tests |

Verify: Done when the calls, results and reports of all stored code runs are equal from the file to those from `code-run/`, the plan and first calls of every suite run are equal, and the messages and report of the present judges are equal.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, section 9, step 14b
- source — docs/records/decisions.md, D524 (yy)

## Notes

- Decision: 2026-12-28 — a draft, not refined. It stands between stories 7 and 8 of this epic.
- Decision: 2026-12-28 — the critic has read the step, so REQ-09 is met and 14b-2 can start in its turn.
- Decision: 2026-12-28 — 14b-1 to 14b-3 can be built beside stories 6 and 7, from 13b to 14.8, by the table *What can start after what in part B* of section 9. 14b-2 needs 10e, 10g and 13a, and 14b-7 needs 14.1. The `after` of this story names a whole story, so the board shows it after story 7 although these parts need not wait.
- Decision: 2026-12-28 — the copies of the sources come with this story and not with 10e of story 1, because no step reads them before.
- Dropped: 2026-12-28 — the pass is 1 pass in 6 packages (D524 (zz)). Replaced by stories 15 and 11 of this epic, which hold the requirements that still hold.
