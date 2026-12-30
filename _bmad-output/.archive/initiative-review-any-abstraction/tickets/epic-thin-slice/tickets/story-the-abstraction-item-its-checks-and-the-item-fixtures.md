---
id: 1
type: story
title: "The Abstraction item, its checks and the item fixtures"
parent: epic-thin-slice
covers: [E01-REQ-02, E01-REQ-03, E01-REQ-04]
okrs: []
invariants: [INV-3, INV-4]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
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
- **E01-REQ-03 — Unknown key:** IF an items file holds a key that the item form does not name, THEN the items check shall refuse the file and name the key (D493, AD-2).
- **E01-REQ-03 — Unknown kind:** IF an item has a kind outside the 15 forms, THEN the items check shall turn it into `other`, keep the item and list the word in the coverage report (D493, AD-3).
- **E01-REQ-03 — Owner of a rule item:** IF the cited lines do not name the parent of a rule item of the design tree, THEN the items check shall refuse the item.
- **E01-REQ-04 — Stable id:** WHEN 1 document is read twice, the item id of each part shall be the same in both runs.
- **E01-REQ-04 — Namesakes:** WHEN 2 children of 1 parent have 1 name, the second shall take the suffix `~2` in the order of the source.

## Invariants & Boundaries

- Binding invariants: `INV-3` (no invented owner), `INV-4` (no invented names)
- Must not change: the abstraction forms of the code review; the engine imports none of them.
- Fixed by a ruling: the place of a rule with no owner (D427), and every design detail of the item (D493): the form and its `sourceRoot`, `changeText` and unknown-key refusal (AD-2 and the section The Abstraction item), the closed list of 15 kinds with `other` and `kindWord` (AD-3), and the id built from the tree and the name path with its segment rule and `~2` namesakes (AD-4). The builder builds on the architecture and decides none of them.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-02 | A hand-written items file of an eval document | Both trees load; no siblings field | Unit test |
| E01-REQ-03 | A name that does not stand in its lines | The item is refused with its reason | Negative unit test |
| E01-REQ-03 | A rule item of the design tree with an unnamed parent | The item is refused | Negative unit test |
| E01-REQ-03 | A file with a misspelled key, and an item of an unknown kind | The key is named and the file refused; the kind becomes `other` | Negative unit test |
| E01-REQ-04 | 1 document read twice | The same ids | Unit test |
| E01-REQ-04 | 2 namesakes under 1 parent | `~2` on the second | Unit test |

Verify: Read the item form and its unit tests against AD-2, AD-3 and AD-4, and read that each case of the table has a written test. The builder runs no test (D495); story 10.1 runs them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR1, FR2, FR3, FR4
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-2, AD-3, AD-4, AD-21, section The Abstraction item
- source — docs/records/decisions.md, D426, D427

## Notes

- Paid runs: none; no test runs in this phase, and story 10.1 runs the unit tests (D495).
- Settled by D493: the item stores no siblings; they come from the parent, and a check still declares `siblings` as an input.
- Assumption: the way in from a prepared run folder of the code review belongs to the migration test story, not to this story.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — replaced by story 7.18, which rewrites the item form as the abstraction record with a type and relations in their own list; the files written in the first pass stay in the branch as the base (D503).
