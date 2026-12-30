---
id: 4
type: story
title: "The Compression Failure judge"
parent: epic-generic-judges
covers: [E03-REQ-09, E03-REQ-10]
okrs: []
invariants: [INV-8, INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The Compression Failure judge

## Description

1 call asks the question of the book for Compression Failure, "Does this code group into recognizable steps, or does every line demand equal attention?", applied to the parts of an item, with the purpose that a group of parts shares as its input. The check is CF1, with its own judge file (D492), and its procedure stands in the section The checks of the first release of the architecture (D493).

## Requirements

- **E03-REQ-09 — Compression question:** The Compression Failure check shall ask the question of the book on the parts of an item, with the purpose that a group of parts shares as input.
- **E03-REQ-09 — Whole only:** The record shall skip partial contents, so a partial item reaches no call of this check.
- **E03-REQ-09 — Failure only:** The judge body shall name no direction and no fix.
- **E03-REQ-10 — Compression gate:** The record shall declare `Needs all: name, contents`, `Minimum parts: 5`, `Partial contents: skip` and `Unit: item`, so the plan sends an item only where 5 or more parts are visible, read by script at no model cost (D492, D493, AD-9).
- **E03-REQ-09 — Procedure:** The body shall write the procedure of CF1: write the purpose of each part in order, ask whether the parts group by a schema the field commonly knows, by repeated shapes or by a shared purpose, and report only where none of the 3 engages, naming the parts that do not group (D493).
- **E03-REQ-09 — Rules entries:** The body shall quote "When code offers no matching schema, no repeated shapes, and no shared purpose, neither path engages, so each element stays in working memory as an individual item." and shall state that a group whose shared purpose a reader can name from its parts is no compression failure, even where the document gives it no heading (D493).

## Invariants & Boundaries

- Binding invariants: `INV-8` (framed by failure), `INV-9` (absence is no defect)
- Must not change: the judge bodies of the code review, and the form of the records that story 7.5 builds.
- Fixed by a ruling: the question of this story is the question of the book (analysis section 3); no screen stands in the thin slice (D501, AD-9), and the cheap gate is the record line `Minimum parts: 5`, because a script measure such as phase marks and nesting depth does not exist for a document (D492, D493). The builder builds on the architecture and decides none of the gate, the needs, the unit or the procedure.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-09 | The judge body | The question of the book word for word | Read against the manuscript by `.claude/rules/prose.md`, section 6; the quote check runs in story 10.1 |
| E03-REQ-09 | A partial item | No call of this check | Test at no model cost |
| E03-REQ-10 | The record | `Minimum parts: 5` | Read |
| E03-REQ-10 | An item with 4 visible parts, and an item with 5 | No call, and a call | Test at no model cost |

Verify: Read the judge body against the book sentence of its question and the procedure of the architecture, read the gate line of the record, and read the match tests, which are written to give the stated calls. The builder runs no test (D495); story 10.1 runs them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-generic-judges/epic-generic-judges.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR12, FR14
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-7, AD-9, section Explicitly deferred decisions
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-review-any-abstraction.md, section 3, story 4.4
- source — docs/records/decisions.md, D335, D427, D467, D474, D492, D501, D511

## Notes

- Paid runs: none; the wording-test record is story 10.3 and the run is story 10.4 (D495).
- Decision: 2026-12-10 — the question of this story is the question of the book and no longer "does the name of the whole hide a part that the reader needs to know" (analysis section 3).
- Decided by D510: the judge is written in phase 1 and stays in the first release only where it passes its own gate in phase 2 (story 10.6); a failure moves it to a backlog ticket with its measured result.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — void: the check CF1 leaves the review of any abstraction (D503); story 4.12 removes its files.
