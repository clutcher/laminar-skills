---
id: 10
type: story
title: "The counting rule of the 1-round goal"
parent: epic-rulings-of-the-write-phase
covers: [E12-REQ-05]
okrs: []
invariants: [INV-1, INV-2, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The counting rule of the 1-round goal

## Description

The counting rule of the fictional briefs reads the bands of OKR-10 in the words of its builder. Kind of work: local record (builder B).

## Requirements

- **E12-REQ-05 — Bands:** The counting rule shall state the bands of D509 and D510 only: Passable, the release gate, 0 fails in the second review after at most 1 fix on 1 brief; Good, 0 fails in the first review on 1 brief; Excellent, 0 fails in the first review on 1 brief per architecture template.
- **E12-REQ-05 — Cause:** The counting rule shall keep the step that marks each fail with 1 cause: the architect, the judge or the guide.
- **E12-REQ-05 — Dodge:** IF a document dodges its brief, THEN the counting rule shall count it as a fail of that brief, whatever its count of findings.
- **E12-REQ-05 — Fixed brief:** The counting rule shall keep the brief that Passable and Good are read on named before the first run.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-12`
- Not covered: the briefs themselves and the run of the goal (story 10.19).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| Bands | Given step 11 | Then it holds the 3 bands and no other reading | Read beside the row OKR-10 of the PRD |
| Dodge | Given step 7 | Then a dodged brief counts as a fail | Read |
| Cause | Given step 10 | Then the 3 causes stand | Read |

Verify: Read steps 7, 10 and 11 against each row; no test is written.

## Notes

- File: `.workspace/briefs/one-round-goal/README.md`, in the ignored folder with no tracked copy: copy it to a backup outside the tree before the edit, and edit no other file there.
- The README cites some ids that the merge of the record dropped: change each to an entry that stands.
- 2026-12-30 — done. Verify: in .workspace/briefs/one-round-goal/README.md (local, not published) step 7 makes a dodged brief a fail, step 10 names the 3 causes, and step 11 holds the 3 bands of the row OKR-10 of the PRD and no other reading.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-rulings-of-the-write-phase/epic-rulings-of-the-write-phase.md, section Requirements
- source — docs/records/decisions.md, D516, D495
- 2026-12-23 — written in phase 1 for the rulings of D516 (D495), nothing run: the state is in-review, which here means written and unverified; no test is written for it, and no checklist, eval or laminar review has run on it.
- Commit: none, because the file is local, in the ignored folder `.workspace/`.
