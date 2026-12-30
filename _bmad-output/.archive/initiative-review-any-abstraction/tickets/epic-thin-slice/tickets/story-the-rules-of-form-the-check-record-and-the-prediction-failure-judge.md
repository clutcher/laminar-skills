---
id: 5
type: story
title: "The rules of form, the check record and the Prediction Failure judge"
parent: epic-thin-slice
covers: [E01-REQ-05, E01-REQ-06]
okrs: []
invariants: [INV-7, INV-8, INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: high
---

# The rules of form, the check record and the Prediction Failure judge

## Description

The rules of form of agent bodies reach the folder of the generic judges first, then the first generic judge, Prediction Failure, is written with its check record as data lines in its body. 1 record feeds the judge, the guide, the findings and the project conventions.

## Requirements

- **E01-REQ-05 — Folder covered:** The rules of form of agent bodies and their checks shall cover the folder of the generic judges.
- **E01-REQ-05 — Generic headings:** The rules of form shall require generic headings and shared blocks, such as the source under review, in a generic body.
- **E01-REQ-05 — Land first:** The change of the rules of form shall land before the first generic body.
- **E01-REQ-06 — Data lines:** The judge body shall hold the record of its check as data lines beside the text of the check, and its frontmatter shall hold only agent fields.
- **E01-REQ-06 — Check id:** The record of the Prediction Failure check shall hold the id PF1, a 2-letter failure marker and a number, and an id shall never be renamed or reused (D492).
- **E01-REQ-06 — Judge file:** The check PF1 shall have its own judge file, `judge-prediction-failure-pf1.md`, so a check changes or moves to another model alone (D492).
- **E01-REQ-06 — Record form:** The record shall stand under `### PF1: <what it compares>` inside `## How to work` as 11 data lines, in this order: `Check`, `Failure`, `Tier`, `Needs all`, `Needs any`, `Minimum parts`, `Partial contents`, `Unit`, `Kinds`, `Question` and `Guide` (D493, AD-7).
- **E01-REQ-06 — Needs of PF1:** The record of check PF1 shall declare `Needs all: name` and `Needs any: contents, partialContents, boundary` (D511).
- **E01-REQ-06 — Procedure of PF1:** The body shall write the procedure of PF1 as the section The checks of the first release of the architecture gives it: the prediction from the name and the boundary first, then what the item holds or does, then the comparison of the 2 sentences.
- **E01-REQ-06 — Reader:** WHEN a script reads the judge body, it shall list the id, tier, needed inputs, minimum parts, partial contents rule, unit, kinds and question of the check.
- **E01-REQ-06 — Minimum parts:** A record line `Minimum parts` shall let the plan send an item only where enough parts are visible, and PF1 shall hold `none` (D492).
- **E01-REQ-06 — Tier narrower:** IF a record has the tier narrower and no recorded ruling, THEN the reader shall refuse it.
- **E01-REQ-06 — No fix:** IF the body of the judge names a direction or a fix, THEN the checks of the checklist shall report it.

## Invariants & Boundaries

- Binding invariants: `INV-7` (book only), `INV-8` (framed by failure), `INV-9` (absence is no defect)
- Must not change: the judge bodies of the code review and their rules of form for code.
- Fixed by a ruling: the id form with a failure marker and its own judge file for each check (D492), the needs of PF1 (D511), the data lines in the body and the model set by the plan alone (D498, D511), the rules of form for the generic folder (D492), and the form of the block, its 11 lines and its heading (D493, AD-7). The builder builds on the architecture and decides none of them.
- The change of the rules of form edits `.claude/rules/agent-bodies.md`, the scopes of `.claude/maintainer-settings.json` and `ruled-sentences.md`; each is a change like any other, by `.claude/rules/decider.md`, section 6.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-05 | The rules file, the settings scopes and the ruled sentences | The generic folder and its generic headings named | Read |
| E01-REQ-06 | The body of the PF1 judge | The reader lists id, tier, needs, minimum parts, unit, kinds, question | Unit test |
| E01-REQ-06 | A second record with a used id | The reader refuses it | Negative unit test |
| E01-REQ-06 | A record of tier narrower with no ruling | The reader refuses it | Negative unit test |

Verify: Read the rules file, the scopes of the settings and the ruled sentences for the generic folder, and read the unit test of the reader: it lists the record of PF1 and refuses the 2 bad records. The builder runs no test and no checklist (D495); story 10.1 runs them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR10, FR12, FR13, FR19, FR20
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-7, AD-18, AD-19
- related — _bmad-output/backlog/story-a-redo-of-the-conventions-architecture.md
- source — docs/records/decisions.md, D335, D427, D474, D492, D501, D511

## Notes

- Paid runs: none. The checklist run on the generic folder, the unit test of the reader, the wording-test record of the body of the judge by `.claude/rules/agent-bodies.md`, section 14, and the development reruns are stories 10.1 and 10.3 (D495).
- Decided by D498 (AD-18): the judge starts on Sonnet and moves to Haiku alone, by its own judge file, only after it matches Sonnet on held-out items; no Haiku move is part of this story.
- Backlog 84 keeps the conventions hook, the validation command and the code-style side; only the rules-as-data part with ids and tiers is built here.
- This story absorbs the earlier story of the Prediction Failure judge, which is dropped.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — replaced by stories 7.17, 7.20 and 7.23: the generic body form, the reader of the `laminarCheck` key in place of the check record, and the PF1 judge rewritten on Haiku (D498, D501, D511).
