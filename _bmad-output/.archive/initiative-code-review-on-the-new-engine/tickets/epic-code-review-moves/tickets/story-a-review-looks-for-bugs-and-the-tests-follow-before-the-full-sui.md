---
id: 11
type: story
title: "The packages are joined, proved and their bugs fixed"
parent: epic-code-review-moves
covers: [E02-REQ-04]
invariants: [INV-1, INV-2, INV-3, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [14, 15, 16, 17, 18, 19]
refined: false
hitl: true
risk: high
---

# The packages are joined, proved and their bugs fixed

## Description

The 6 packages are joined, the proof runs once at no model cost, 1 fresh reader reads the joined result, and the faults are fixed.

## Requirements

- **E02-REQ-04 — Proof at the end:** WHEN the pass is joined, every message to an agent shall equal the stored one and the stored answers shall give the same reports, both at no model cost, apart from the known differences of section 9.
- **REQ-01 — Every row:** `prove-code-review.mjs` shall pass on every row of section 9, among them the names of lines, the decisions of a user and the truth checks with 0 false.
- **REQ-02 — Fresh reader:** 1 reader that built no package shall read the joined result for bugs, and each bug shall be fixed or have a written reason.
- **REQ-03 — Tests:** The tests and the checklist shall pass, with a test for each fixed bug that a script test can show.
- **REQ-04 — Unequal:** IF a message or a report differs with no name in section 9, THEN the branch shall not land (INV-1).
- **REQ-05 — Engine proof:** The calls, results and reports of the engine from the file shall equal those from `code-run/` on every stored code run, and the plan and first calls on every suite run, with the records chosen by the file alone and no filter by judge.
- **REQ-06 — Present fixes:** A fix that the present review on the main branch got meanwhile shall stand on the pass too.
- **REQ-07 — Cost:** WHEN a paid run is proposed, the session shall state its estimate, get the go of the person who runs the session first and record the measured cost.

Verify: Done when the command of the proof passes on every row, the tests and the checklist pass, and each bug of the fresh reader is fixed or has a written reason.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, section 9
- source — docs/records/decisions.md, D524 (zz)

## Notes

- Decision: 2026-12-28 — a draft, not refined (D524 (zz)).
- This was story 2.11. It also takes the proofs of stories 2.2 and 2.13.
- 2026-12-29: in progress. The command of the proof ran on 2,133 stored runs, with these results equal: 21,740 of 21,740 messages; 633 of 636 of the second look, with 3 known; 2,356 of 2,380 report files, with 24 known; 26,919 line names; the cost, the forms and the parity. The checklist is clean with 7,933 tests. 2 fresh readers review the whole, and their results are open.
- 2026-12-29: closed. Command of the proof: all 16 rows green on 2,133 stored runs after the repairs of the fresh readers, each difference a named one (messages 21,740 of 21,740, second look 633 of 636, reports 2,356 of 2,380, parity 165 of 165). After the last fix of the branch the rows messages, second look and reports ran again with the same counts and exit 0; the other rows did not run again after the last commits.
- 2026-12-29: closed. Tests and checklist: the full checklist on 0256c2a2 is clean: `check.mjs --all` 0 defects, fake run 81 PASS and 0 FAIL, tests 7,744 pass, 0 fail, 3 skipped.
- 2026-12-29: closed. Fresh readers: 2 read the joined pass, 1 the scripts of the review and 1 everything around them; their faults are repaired, each with a test or a measurement, and what was left as it was stands with its reason in backlog 238 to 243 and the other tickets filed from the switch.
