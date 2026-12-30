---
id: 56
type: story
title: "A count of the FF1 calls on pure value sets"
parent: epic-test-evaluate-fix
covers: [E09-REQ-100]
okrs: []
invariants: [INV-12]
context: []
after: []
refined: true
hitl: false
risk: low
---

# A count of the FF1 calls on pure value sets

## Description

It is known how many FF1 calls go to a heading or a type that holds only the values of a closed set.

## Requirements

- **E09-REQ-100 — FF1 on value sets:** Before the first paid run of FF, the FF1 calls on abstractions that hold only the values of a closed set shall be counted, at no model cost.

## Invariants & Boundaries

- Binding invariants: `INV-12`
- Must not read: the closed half of the code cases.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-100 | The eval inputs | The count and its places | Script, output read |

Verify: Done when the count stands in the notes, at no model cost, and a rule follows only from the count.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements

## Notes

- A free check of step 0: no model call.
- 2026-12-26, count (E09-REQ-100), at no model cost: code, 0 of 62 FF1 calls go to an abstraction that holds only the values of a closed set; eval documents, 285 calls, 0 pure value sets and 1 borderline.
- 2026-12-26: the document sets are found by short texts and heading words, so a set with long descriptions could be missed.
- 2026-12-26: of the 25 eval documents, 18 are counted on stored model readings, 4 on generated lists and 3 on readings made from the expected abstractions.
- 2026-12-26: no rule follows from the count.
- Evidence, scratch files outside the repository: code, `node /var/tmp/p2/up1-classes-2/joined/stepZero.mjs`, result in `step-zero.json` beside it; eval documents, `node /var/tmp/p2/integrity/tmp/count-documents.mjs`, result in `count-documents.json` beside it; which sets are pure is judged from the FF1 messages there.
