---
id: 11
type: story
title: "A decision tree may join its branches and have any depth"
parent: epic-engine-is-ready
covers: [E01-REQ-08]
invariants: [INV-1, INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [10]
refined: false
hitl: false
risk: medium
---

# A decision tree may join its branches and have any depth

## Description

A tree is the order of the questions of 1 failure. Today a branch that joins again is never asked, and a tree has at most 4 stages. This story takes both limits away. It also gives a scale to a type that stands in a block of code or of GraphQL in a document, and to its methods and fields. No stored run holds either case, so unit tests are the only proof.

## Requirements

- **E01-REQ-08 — Free tree:** The new engine shall join 2 branches again and shall hold no limit of 4 stages.
- **REQ-01 — Joined step:** WHEN 1 of 2 branches reaches a joined step, the engine shall ask that step 1 time.
- **REQ-02 — Circle:** IF the steps of a tree wait for each other in a circle, THEN the engine shall stop before the first call and name the steps.
- **REQ-03 — Type in a code block:** WHEN a document declares a type in a block of code or of GraphQL, the type shall have the scale `class`, a method or a field with arguments the scale `method`, and every other field the scale `variable`.
- **REQ-04 — Own commit:** The builder shall land REQ-03 in a commit of its own, because it changes behavior.
- **REQ-05 — Code review unchanged:** WHEN REQ-03 has landed, the review of a document by the code review shall equal its baseline of story 1.5.
- **REQ-06 — Equal:** WHEN the engine command of story 1.5 runs, the new engine shall give equal calls for the 12 document runs and the 308 stored code runs.
- **REQ-07 — Each commit works:** WHILE the story is built, `abstraction-review` shall pass its tests after each commit.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-2` (Proof before payment), `INV-4` (Old path stays)
- Must not change: the trees of the shipped failures, and the messages and the report of the code review.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-08, REQ-01 | A tree with a joined step and 6 stages | Each step is asked 1 time and the tree ends | Script tests, at no model cost |
| REQ-02 | A tree with a circle | A stop that names the steps, with no call | Script tests, at no model cost |
| REQ-03, REQ-04 | An invented document with 1 type in code and 1 in GraphQL | The 3 scales, in a commit of its own | Script test and read of the commit |
| REQ-05 | The baseline of the review of a document | 0 differences | Comparison command, at no model cost |
| REQ-06 | 12 document runs, 308 code runs | 4,026 and 12,012 equal calls | Comparison command, at no model cost |
| REQ-07 | Each commit | The tests pass | Script tests, at no model cost |

Verify: Done when the tests show a joined step, a tree of 6 stages and a type in a code block with its scale, and the engine command shows no difference.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-engine-is-ready/epic-engine-is-ready.md, section Requirements
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, sections 2 and 9, step 7
- source — docs/records/decisions.md, D524 (yy)

## Notes

- E01-REQ-08, REQ-01, REQ-02 and REQ-06 are landed as 127aaf62.
- Decision: 2026-12-27 — REQ-03 to REQ-05 are in progress on the branch write/names-from-documents.
- The story was built before story 1.10, against the order of `after`.
- Decision: 2026-12-27 — the story is done.
- A field of a type in a block of code is no abstraction of its own, so it has no scale; the fields of GraphQL have one.

### Evidence, checked 2026-12-27 on commits 127aaf62 and fba87d7c

The tests are `free-question-tree` and `scales-of-declared-types` under `.claude/skills/run-checklist/tests/abstraction-review/`, and they passed in this check.

- E01-REQ-08, REQ-01, REQ-02: `free-question-tree` holds a joined step, a tree of 6 stages and a circle that stops with the names of its steps.
- REQ-03: `scales-of-declared-types` holds the scales of a type in a block of code and of GraphQL.
- REQ-04: fba87d7c is the commit of REQ-03.
- REQ-05, REQ-06: the 5 comparisons that read documents or code runs show 0 differences, and the 476 prepared fixtures give 476 same and 0 differ, as reported to this check, which ran no comparison.
- REQ-07: the full checklist is clean with 7,313 tests on the joined state, as reported to this check.
