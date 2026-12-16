---
id: 5
type: story
title: "The rules of form, the check record and the Prediction Failure judge"
parent: epic-thin-slice
covers: [E01-REQ-05, E01-REQ-06]
okrs: [OKR-1, OKR-2]
invariants: [INV-7, INV-8, INV-9]
context: [_bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [1]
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
- **E01-REQ-06 — Check id:** The record of check P1 shall hold an id of a failure marker and a number, and an id shall never be renamed or reused.
- **E01-REQ-06 — Needs of P1:** The record of check P1 shall declare the name as needed and 1 of contents, partial contents or boundary as needed in any case.
- **E01-REQ-06 — Reader:** WHEN a script reads the judge body, it shall list the id, tier, needed inputs, unit, kinds and question of the check.
- **E01-REQ-06 — Tier narrower:** IF a record has the tier narrower and no recorded ruling, THEN the reader shall refuse it.
- **E01-REQ-06 — No fix:** IF the body of the judge names a direction or a fix, THEN the checks of the checklist shall report it.

## Invariants & Boundaries

- Binding invariants: `INV-7` (book only), `INV-8` (framed by failure), `INV-9` (absence is no defect)
- Must not change: the judge bodies of the code review and their rules of form for code.
- Fixed by a ruling: the id form (D462), the needs of P1 (D463), the data lines in the body and the model set by the plan alone (D470), the rules of form for the generic folder (D466).
- Left to the builder (PROPOSED): the exact form of the data lines, the heading they stand under, and whether 2 checks of 1 failure share 1 body (decided in E03); the builder writes the chosen form into this story, never into the decisions record (D476).
- The change of the rules of form edits `.claude/rules/agent-bodies.md`, the scopes of `.claude/maintainer-settings.json` and `ruled-sentences.md`; each is a change like any other, by `.claude/rules/decider.md`, section 6.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-05 | A body in the generic folder | The checks of form read it | Checklist |
| E01-REQ-06 | The body of the P1 judge | The reader lists id, tier, needs, unit, kinds, question | Unit test |
| E01-REQ-06 | A second record with a used id | The reader refuses it | Negative unit test |
| E01-REQ-06 | A record of tier narrower with no ruling | The reader refuses it | Negative unit test |

Verify: Run the checklist and the unit test of the reader, and read that the reader lists the record of P1 and refuses the 2 bad records.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR10, FR12, FR13, FR19, FR20
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-7, AD-18, AD-19
- related — _bmad-output/backlog/story-a-redo-of-the-conventions-architecture.md
- source — docs/records/decisions.md, D335, D427, D429, D436, D437, D462, D463, D466, D470

## Notes

- Paid runs, each under the spending limits of the person who runs the session (INV-12): the wording-test record or A/B that the body of the judge needs by `.claude/rules/agent-bodies.md`, section 14, and the development reruns on the eval documents that are not held out.
- Open question: the judge starts on Sonnet and moves to Haiku only after it matches Sonnet on held-out items (AD-18); no Haiku move is part of this story.
- Backlog 84 keeps the conventions hook, the validation command and the code-style side; only the rules-as-data part with ids and tiers is built here.
- This story absorbs the earlier story of the Prediction Failure judge, which is dropped.
