---
id: 5
type: story
title: "The join rule of UP counted on the stored answers"
parent: epic-settled-engine
covers: [E15-REQ-08]
okrs: []
invariants: [INV-1, INV-2]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [4]
refined: true
hitl: false
risk: low
---

# The join rule of UP counted on the stored answers

## Description

A count at no model cost on the stored answers of the measured runs shows what the join rule of UP changes: the findings joined, the findings kept apart because they share 1 entry, the right findings lost or doubled, under the plain rule and under the narrower form of the architecture.

**Files.**

- A count script and its output outside the public tree, under .workspace/; the counts go into the notes of this story

**Depends on:** 15.4. **May run beside:** 15.6, 15.7, 15.8, 15.9, 15.10, 15.15 to 15.20.

## Requirements

- **E15-REQ-08 — The join counted:** WHEN the join rule is written, a count on the stored answers at no model cost shall show which findings it changes.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-08 | The stored answers of the 3 runs | A count for the rule as written and for the narrower form, with no text of a held-out line | Script, output read |

Verify: The counts of joined, kept apart and changed findings stand in the notes of this story.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, section 4, Joining groups that share an entry
- source — docs/records/decisions.md, D524

## Notes

- If the count shows that the rule as written loses a right finding, the builder reports it and changes nothing; the ruling is the maintainer's.
- No file of the closed half is opened.
- 2026-12-25: counted at no model cost on 3 stored runs. Right findings 24.0 of 40 and wrong findings 2.3 of 45, the same before and after the join. 122 groups became 121. With all 5 questions asked at once, 149 groups became 129.
- 2026-12-30 — Dropped: D524 (mm) replaces the join rule that this count was made for. The notes hold the joined and changed findings and no count of the findings kept apart.
