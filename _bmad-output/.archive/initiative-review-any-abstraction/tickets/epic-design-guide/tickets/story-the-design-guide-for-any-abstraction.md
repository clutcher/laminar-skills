---
id: 1
type: story
title: "The design guide for any abstraction"
parent: epic-design-guide
covers: [E07-REQ-01, E07-REQ-02, E07-REQ-03, E07-REQ-04, E07-REQ-05, E07-REQ-06, E07-REQ-07, E07-REQ-08, E07-REQ-09]
okrs: []
invariants: [INV-7, INV-8]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: high
---

# The design guide for any abstraction

## Description

The guide gives the 2 principles with their procedures and, for each check record of the review, its failure, its question and a check the writer runs on the own work. It adds no rule the review does not hold, and a rules check compares it with the records.

## Requirements

- **E07-REQ-01 — Core from the records:** The guide shall hold, for each check record of the review, its failure, its question, its guide sentence and a self-check that the writer runs on the own work.
- **E07-REQ-02 — Self-check by failure:** Each item of a self-check shall be the question of 1 failure.
- **E07-REQ-03 — Principles:** The guide shall hold the 2 principles with their procedures in the words of the book, as the way to fix what a self-check finds.
- **E07-REQ-04 — Laminar rules only:** The guide shall hold only laminar rules, and no check id without a record.
- **E07-REQ-05 — Review's own:** A guide sentence that is the own procedure of the review shall be labelled as the own procedure of the review and never as a sentence of the book.
- **E07-REQ-06 — Book sentence:** Each rule of the guide shall cite its book sentence, and each quote shall stand in the manuscript.
- **E07-REQ-07 — Equal sentence:** The guide sentence of a rule shall equal the guide sentence of its record.
- **E07-REQ-01 — Layout of the core:** The core shall hold, in this order: when to read it as a plain action; the questions of writing in the book's words; 1 `###` heading per failure in the rank order of the book, whose heading names the ids of its records, such as `### Prediction Failure (PF1)`, with under it the `Question`, the `Guide` sentence of each record byte for byte with its label `(book)` or `(the review's own)`, and 1 numbered failure question per record that the writer runs on each named part they wrote; and how to fix what a self-check finds (D493, AD-16).
- **E07-REQ-08 — Check of the checklist:** A new rules check of the checklist, `guide-records`, shall read the records with the same reader as the plan and report a record whose `Guide` sentence is not in the guide (class `guide-sentence-missing`), an id in the guide that no record holds (class `guide-check-id-unknown`) and a label that differs from the record (class `guide-source-label-wrong`) (D493, AD-16).
- **E07-REQ-09 — Core only:** The guide shall hold no topic slice in phase 1.

## Invariants & Boundaries

- Binding invariants: `INV-7` (book only), `INV-8` (framed by failure)
- Must not change: the check records, which the guide reads; the code-style skill.
- Fixed by a ruling: the guide is `abstraction-guide` (D432); only laminar rules (AD-19, D465); each self-check item is a failure question (`.claude/rules/authority.md`, section 4).
- Fixed by a ruling (D493, D510, AD-16): the layout of the core, the form of the self-check, the check `guide-records` and its 3 classes, and the first release shipping the core only with no topic slice. The builder builds on the architecture and decides none of them.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-01, E07-REQ-02 | The guide and the check records | Each record has its failure, question, guide sentence and self-check item | Read |
| E07-REQ-06 | Each quote of the guide | 1 or more from `grep -c -F` against the manuscript | Read against the manuscript by `.claude/rules/prose.md`, section 6; the quote check runs in story 10.1 |
| E07-REQ-07 | A guide sentence and its record | Equal | Unit test of the rules check |
| E07-REQ-08 | A record with no guide sentence in the guide, an id with no record, and a wrong label | The rules check reports each by its class | Negative unit test |
| E07-REQ-01 | The headings of the core | 1 heading per failure, naming the ids of its records | Read |
| E07-REQ-09 | The guide folder | No topic slice | Read |

Verify: Read the unit test of the rules check `guide-records` and read each rule of the guide against its book sentence and its record. The builder runs no test and no checklist (D495); story 10.1 runs them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-design-guide/epic-design-guide.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR24
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-7, AD-16, AD-19
- source — docs/records/decisions.md, D426, D432, D465, D467, D474

## Notes

- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T3-46: the plugin as a source for the architect: database structure as an abstraction and generic rules for decisions; see also backlog 44.
- Paid runs: none; the run of the checklist on the guide is story 10.1 and the A/B is story 10.11 (D495).
- Decided by D432, D493 and D509 (AD-16, OQ-6): the guide is a core built from the records, a topic slice is written only where the A/B shows the core misses a planted failure of that topic, and a slice is chosen by its name; the slices stay out of the first release.
- The guide sentence of each record is a draft that passes the A/B of story 10.11 before the guide ships.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — replaced by stories 2.4 to 2.7: the guide is 6 files of design guidance inside the book (D509), built from the `laminarCheck` declarations (D501), with no WM or CF section (D503).
