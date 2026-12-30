---
id: 6
type: story
title: "The Haiku extractor, its workflow and the checked return"
parent: epic-extraction-and-coverage
covers: [E02-REQ-19, E02-REQ-20, E02-REQ-21]
okrs: []
invariants: [INV-3, INV-4]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [5]
refined: true
hitl: false
risk: high
---

# The Haiku extractor, its workflow and the checked return

## Description

Step 9 of the order of work, the agent half: the extractor body that returns only spans, with the stated rules, the `decision` span and the stated relations, and the extract workflow that starts 1 extractor per batch on Haiku at low effort and checks each return against its schema.

## Requirements

- **E02-REQ-19 — Extractor return:** The Haiku extractor shall return only spans, each a line range and the quoted text, for the named parts, the stated rules and the stated relations of the stated parts that are no heading, and the stated parts it left out with a reason, 1 call per batch, at low effort.
- **E02-REQ-20 — Extract workflow:** The extract workflow shall start 1 extractor per batch with the new return form, set `additionalProperties: false` in its schema and use the model and effort of the plan.
- **E02-REQ-21 — No invented owner or name (INV-3, INV-4):** IF the source states no owner for a rule, THEN the extractor shall keep the rule as its own abstraction under each section that states it, with its `decision` span set (D427); IF the source states no name or body for a part, THEN the extractor shall add none.

## Invariants & Boundaries

- Binding invariants: `INV-3`, `INV-4`
- Must not change: the extractor of the code review.
- Fixed by a ruling: Haiku at low effort (D498); no invented owner or name (D427, D292); a rule with no owner is its own abstraction under each section that states it (D427).
- Fixed by the architecture: `agents/abstraction-review/extractor.md` is rewritten to spans only, relations and `decision`; `workflows/abstraction-review-extract.js` takes the new return form; the extractor moves to a larger model only where its own extraction measure fails in phase 2 (AD-18).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-19 | The extractor body | It returns only spans and the left-out parts, never an id, a type or a word of its own | Read |
| E02-REQ-21 | The body rule on a rule with no owner | The rule stands as its own abstraction under each section, with `decision` set | Read |
| E02-REQ-20 | The workflow file | 1 call per batch, `additionalProperties: false`, the model of the plan | Read |

Verify: Read the body and the workflow against AD-5, AD-18 and the section What the checked Haiku extractor extracts; the builder runs no wording test or fake run (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-and-coverage/epic-extraction-and-coverage.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-5, AD-18
- source — docs/records/decisions.md, D292, D427, D498

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 (fake run of the workflow), story 10.3 (wording-test record) and story 10.15 (3 extractions), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - WorkflowArgs createExtractArgs must read model and effort from the frontmatter (6.4)
  - body is about 1150 words, long for Haiku low
  - vocabulary rows extractor (still 'Abstraction items', EXTRACTOR_MODEL), stated text, batch file .txt, left-out part, stated relation, RELATION_VALUES, CHANGE_MARKS, TREES
- Open question: a 'Rule:' line under a heading (AD-4 style) puts the decision on the heading abstraction in the expected files of 5.4, and the extractor cannot; a script owner is needed (the heading script sets the decision, or the merge). OKR-13 counts these as unmatched until it is decided.
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.4 of epic step-engine replaces the extract workflow and the place of the extractor schema. The text above stays as the record of what was written.
- Decision: 2026-12-24 — D523 replaced the extractor agent that this story wrote; epic extraction-by-scripts (stories 14.1, 14.4 and 14.9) holds the work, and this story stays as the record.
- Dropped: 2026-12-24 — stories 14.4 and 14.9 of epic extraction-by-scripts replace the whole result of this story (D523), so nothing of it is left to review.
