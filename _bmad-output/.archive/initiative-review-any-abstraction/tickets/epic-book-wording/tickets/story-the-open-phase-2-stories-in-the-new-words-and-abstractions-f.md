---
id: 5
type: story
title: "The open phase 2 stories in the new words and abstractions file version 3"
parent: epic-book-wording
covers: [E11-REQ-07]
okrs: []
invariants: [INV-1]
context: [_bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md]
after: [2, 3, 4]
refined: true
hitl: false
risk: low
---

# The open phase 2 stories in the new words and abstractions file version 3

## Description

The open stories of epic test-evaluate-fix name what phase 2 will find on disk after the rename.

**Files:** `_bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/` (`tickets.toml`, the story files of 10.1, 10.3, 10.14 to 10.17 and 10.19, and the epic file).

The changes: version 2 becomes version 3 wherever a frozen or read file is named; the fake run of the judge workflow shows the refusal of an old key such as `childIds`; an abstraction's structure is named with the 4 terms; the measure of 10.19 reads that the 1 fix moves a detail under an inner abstraction rather than renaming it.

## Requirements

- **E11-REQ-07 — Phase 2 stories:** Each open story of epic test-evaluate-fix shall name the abstractions file as version 3 and the structure of an abstraction with the 4 terms.
- **E11-REQ-07 — Old-word read:** Story 10.17 shall read, on the stored results of phase 2, that no `why` of a judge uses parent, child, children or named part, and how many UP1 answers judge an inner abstraction against the enclosing abstraction (target 0), at no model cost.
- **E11-REQ-07 — History:** IF a story is done or dropped, THEN it shall stay as written.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words)
- Must not change: The requirements, the paid-run limits and the order of epic test-evaluate-fix.
- Done and in-review stories, the decisions record, book quotes and eval fixtures keep their words.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-07 | `rg -n -w 'parent\|child\|children\|named part\|version 2'` on the open phase 2 files | Only the `parent —` label of References and history lines | Read |
| E11-REQ-07 | The initiative after the edits | `problems`, `drift` and `order_conflict` empty | `tickets.py status` |

Verify: Read the open phase 2 stories and run `tickets.py status`.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-book-wording/epic-book-wording.md, section Requirements
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md
- source — docs/records/decisions.md, D512

## Notes

- Phase 1 writes only and runs nothing (D495): every check of the Verification table runs later, by story 10.1 of epic test-evaluate-fix; no paid run here.
- Edited with the Product Owner of BMad, in BMad's fields only.
- Story 10.20 (the wording tests of the code review bodies) was added with this epic and needs no change.
- 2026-12-23 — written in phase 1 for the book words of D512 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (`tickets.py status` and a read of the open phase 2 stories), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - story 10.1 keeps the open question of the fake run of the review of any abstraction
- 2026-12-30 — done. Verify: a search of the ticket files of epic test-evaluate-fix that are not done finds the old words only in 1 verification row of the story of the 3 runs, which names them on purpose, and no `version 2`; `tickets.py status` reports no problems, no drift and an empty `order_conflict`.
