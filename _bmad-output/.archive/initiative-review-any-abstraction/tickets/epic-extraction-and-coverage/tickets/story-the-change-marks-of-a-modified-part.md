---
id: 4
type: story
title: "The change marks of a modified part"
parent: epic-extraction-and-coverage
covers: [E02-REQ-06, E02-REQ-07, E02-REQ-08, E02-REQ-09]
okrs: []
invariants: [INV-4, INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [5, "7.22"]
refined: true
hitl: false
risk: medium
---

# The change marks of a modified part

## Description

An item that changes an existing part shows which parts are unchanged, or is marked partial where its current contents are not known, and a check that needs the whole never reaches a partial item. The item id stays stable across an edit that renames nothing.

## Requirements

- **E02-REQ-06 — Change mark:** Each abstraction shall carry the change mark created, modified, unchanged or removed, with its change text, or no mark where the source describes and changes nothing.
- **E02-REQ-07 — Partial mark:** IF a modified abstraction has no listed current contents in its source, THEN the extractor shall mark it partial and list only its stated children.
- **E02-REQ-08 — Partial never whole:** IF an abstraction is partial, THEN a check that needs the whole shall write `!abstraction.partial` in its `requires` expression, and the match shall send it to no call of that check.
- **E02-REQ-09 — Stable id across an edit:** WHEN an edit renames no abstraction, moves none to another parent and adds no namesake before it, each abstraction id shall stay the same.

## Invariants & Boundaries

- Binding invariants: `INV-4` (no invented names), `INV-9` (absence is no defect)
- Must not change: the match rule of story 7.2 for a whole item; check PF1, which judges only that a stated added part fits the name (D511).
- Fixed by a ruling: the marks `created`, `modified`, `unchanged` and `removed`, the source of the current contents being the source itself, and the first release adding no mark for existing code (D493, AD-6), and the id across an edit (D493, AD-4). The builder builds on the architecture and decides none of them.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-06 | A fixture document that modifies a part | Items with a change mark | Unit test |
| E02-REQ-07 | A modified part with no listed contents | The partial mark and only stated children | Unit test |
| E02-REQ-08 | A partial item and a check that needs the whole | No call | Test at no model cost |
| E02-REQ-09 | 1 document edited without a rename, read twice | The same item ids | Unit test |

Verify: Read the unit tests of the change marks and of the match on partial items, read that each row of the table has a written test, and read the items that the fixture expects against its source lines. The builder runs no test (D495); story 10.1 runs them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-and-coverage/epic-extraction-and-coverage.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR7, FR21
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-4, AD-6, AD-8
- source — docs/records/decisions.md, D273, D467, D511

## Notes

- Paid runs: none; no test runs in this phase (D495).
- Decided by D493 (AD-6, OQ-15): each item carries a change mark, a modified item whose current contents the source does not list is partial, and the source of the current contents is the source itself in the first release.
- Decided by D493 (AD-4, OQ-10): the item id stays stable across an edit that renames no item, moves none to another parent and adds no namesake before it.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Kept: 2026-12-18 — the change marks stay as written (AD-6); the partial mark is checked in `requires` by `!abstraction.partial` (D511).
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.5 of epic step-engine replaces `!abstraction.partial` in a `requires` expression, which is now `wholeOnly`. The text above stays as the record of what was written.
- 2026-12-30 — stays open: the read of the items that the fixture expects against its source lines has no record. The tests pass.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read of the items that the fixture expects against its source lines.
