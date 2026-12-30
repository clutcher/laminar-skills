---
id: 52
type: story
title: "The questions with steps, exceptions or a word for a form are split, after the first measure of UP1"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-48, E09-REQ-82, E09-REQ-97]
okrs: []
invariants: [INV-7, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md]
after: [46, 31, 49]
refined: true
hitl: true
risk: high
---

# The questions with steps, exceptions or a word for a form are split, after the first measure of UP1

## Description

A question that misses in a measure gets an A/B with 3 runs for each form on the same lists. A named question with steps, exceptions or a word for the form of a source is split only where it misses. A smoke of 1 run can only stop a form. A confirming set of lists that shaped no wording is read after the A/B.

**Files.** The agent files of the named questions, their scripts under `analyse-abstractions/` and `scripts/extract/document/text/`, plugin.json, and the guide lines of a changed question.

**Depends on:** 10.46, 10.47 and 10.49. **May run beside:** no story that changes or measures the same questions.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-97 — Questions split on a miss (D524 c, r):** A question of a prediction failure, of an incomplete mental model or of the extraction that holds steps, exceptions or a word for the form of a source shall be split only where a measure shows that it misses or reports wrongly, and the split shall be kept only where the evals show no loss.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-12`
- Must not change: a question that is not named above.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-97 | A question that misses, old and new form on the same lists, 3 runs each | The split is kept only with no loss; a question with no miss keeps its words | Records read |
| E09-REQ-82 | A search of the generic questions and of every module after the reading | No name or test of a form of a source | Search and read |

Verify: Done when each question that missed has an A/B with estimate, go and measured cost and a recorded result, and each question that did not miss is listed as left as it is.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- source — docs/records/decisions.md, D524 (c) and (r)

## Notes

- Decision: 2026-12-26 — this story was *No generic question and no later step reads the form of the source* of phase 1. The measured words stay in phase 1 (D524 r).
- A wording-test record is asked for each changed agent body (E09-REQ-10).
- Decision: 2026-12-26 — D524 (r) rules that a question is split only where a measure shows that it misses or reports wrongly.
- 2026-12-26: the maintainer gives a limit of $5 for the free checks, UP1 on classes, the built checks on the open code cases and their tuning. Every later paid step needs its own go. Each run still states its estimate before and its cost after.
- 2026-12-26: this paid step falls under the 1 limit of $25 for release 1 (E09-REQ-106) and needs no go of its own; it states its estimate before and its cost after.
- 2026-12-30 — Dropped: moved to epic-judges-become-small-questions/story 8.5, by D526 (a).
