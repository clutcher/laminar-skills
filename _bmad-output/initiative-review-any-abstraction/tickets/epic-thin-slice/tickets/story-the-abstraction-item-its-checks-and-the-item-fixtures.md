---
id: 1
type: story
title: "The Abstraction item, its checks and the item fixtures"
parent: epic-thin-slice
covers: [E01-REQ-02, E01-REQ-03, E01-REQ-04]
okrs: []
invariants: [INV-3, INV-4]
context: [_bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [11, 6]
refined: true
hitl: false
risk: high
---

# The Abstraction item, its checks and the item fixtures

## Description

1 item form holds every input of the engine in 2 trees: the design the document describes and the structure of the document itself. Hand-written items files of parts of the eval documents test the later steps apart from the extractor, at no model cost.

## Requirements

- **E01-REQ-02 — Fields:** The items file shall hold for each item its name, kind, kind word, boundary, contents, parent, users, stated limits, change mark, partial mark and source places.
- **E01-REQ-02 — Two trees:** The items file shall hold the design tree and the document tree, and the kinds document and section shall stand only in the document tree.
- **E01-REQ-02 — Siblings derived:** The items file shall store no siblings field, and the siblings of an item shall come from its parent.
- **E01-REQ-02 — Rule with no owner:** The items file shall hold a rule with no owner as an item of kind rule under each section that states it.
- **E01-REQ-03 — Quoted text:** IF a name, boundary or limit does not stand word for word in its cited lines, THEN the items check shall refuse it with its reason.
- **E01-REQ-03 — Owner of a rule item:** IF the cited lines do not name the parent of a rule item of the design tree, THEN the items check shall refuse the item.
- **E01-REQ-04 — Stable id:** WHEN 1 document is read twice, the item id of each part shall be the same in both runs.
- **E01-REQ-04 — Namesakes:** WHEN 2 children of 1 parent have 1 name, the second shall take the suffix `~2` in the order of the source.

## Invariants & Boundaries

- Binding invariants: `INV-3` (no invented owner), `INV-4` (no invented names)
- Must not change: the abstraction forms of the code review; the engine imports none of them.
- Fixed by a ruling: the place of a rule with no owner (D469). The closed list of kinds is PROPOSED in AD-3.
- Left to the builder (PROPOSED): the exact field names and types, the exact id form beyond the examples of D469, and the handling of the closed kind list inside the contracts of AD-2, AD-3 and AD-4; the builder writes the chosen form into this story, never into the decisions record (D476).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-02 | A hand-written items file of an eval document | Both trees load; no siblings field | Unit test |
| E01-REQ-03 | A name that does not stand in its lines | The item is refused with its reason | Negative unit test |
| E01-REQ-03 | A rule item of the design tree with an unnamed parent | The item is refused | Negative unit test |
| E01-REQ-04 | 1 document read twice | The same ids | Unit test |
| E01-REQ-04 | 2 namesakes under 1 parent | `~2` on the second | Unit test |

Verify: Run the unit tests of the item form, which cost no model call, and read that all pass.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR1, FR2, FR3, FR4
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-2, AD-3, AD-4, AD-21, section The Abstraction item
- source — docs/records/decisions.md, D426, D428, D433, D469

## Notes

- Paid runs: none.
- Settled by D475: the item stores no siblings; they come from the parent, and a check still declares `siblings` as an input.
- Assumption: the way in from a prepared run folder of the code review belongs to the migration test story, not to this story.
