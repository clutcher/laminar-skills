---
id: 12
type: story
title: "A check shows that the code review can do all that abstraction-review can"
parent: epic-code-review-moves
covers: []
invariants: [INV-3]
after: [11]
refined: false
hitl: false
risk: medium
---

# A check shows that the code review can do all that abstraction-review can

## Description

Before the skill `abstraction-review` goes, a check shows that the code review has all that it can do (D524 (yy)).

## Requirements

- **REQ-01 — All it can do:** The check shall list each input, each command and option, each slot, each step key and field to show, a tree that branches, joins and has any depth, targets of several ids, batches, given files, `--checks-folder`, `--only` and `--under`, and each other point of the architecture.
- **REQ-02 — Proof of each point:** Each point shall name its proof: a test, or the same check file run in both skills with equal calls and an equal report.
- **REQ-03 — Missing point:** IF a point has no passed proof, THEN the check shall name it, and story 9 of this epic shall not start.
- **REQ-04 — Cost:** WHEN a proof needs a paid run, the session shall state its estimate, get the go of the person who runs the session before it starts and record the measured cost after it.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 to REQ-03 | The list of the check | Each point with a passed proof, or named as missing | Read, script tests and comparisons |
| REQ-04 | Each paid run | Estimate, go and measured cost | Session record |

Verify: Done when each point of the list in section 9 of the architecture names its proof, and each proof passes at no model cost or with its estimate, go and measured cost.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, section 9
- source — docs/records/decisions.md, D524 (yy)

## Notes

- Decision: 2026-12-28 — a draft, not refined.
- 2026-12-29: the row of the proof for the parity is green with 41 abilities. A reader checks the table, and its result is open. Then the user is asked about story 9.
- 2026-12-29: closed. Each ability stands with its case in the parity table of the proof, 41 abilities, and a row with no case fails; the row `parity` is green with 165 of 165 in 53 runs at no model cost. It last ran before the moves between the module boundaries and the last 3 fixes.
- 2026-12-29: closed. 1 reader that built none of it found no ability missing. The maintainer then said that the skill `abstraction-review` goes (D524 (aaa)).
