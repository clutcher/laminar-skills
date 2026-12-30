---
id: 58
type: story
title: "The skills improve-question and run-eval gain the smoke, the reading of real findings and the check of a question against the book"
parent: epic-test-evaluate-fix
covers: [E09-REQ-103]
okrs: []
invariants: [INV-12]
context: []
after: []
refined: true
hitl: false
risk: medium
---

# The skills improve-question and run-eval gain the smoke, the reading of real findings and the check of a question against the book

## Description

The skills `improve-question` and `run-eval` gain the smoke before an A/B, the reading of real findings as useful, arguable or useless, and a check of a new question against the book. A smoke of 1 run can stop a form and never choose one (D524 t).

**Files.** `.claude/skills/improve-question/` and `.claude/skills/run-eval/`.

## Requirements

- **E09-REQ-103 — Skills before the first paid run:** Before the first paid run, the skills `improve-question` and `run-eval` shall hold the smoke before an A/B, the reading of real findings as useful, arguable or useless, and a check of a new question against the book.

## Invariants & Boundaries

- Binding invariants: `INV-12`
- Must not read: the closed half of the code cases.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-103 | The 2 skills | Each of the 3 steps stands with its command or its form of record | Read and checklist |

Verify: Done when the 2 skills hold the 3 steps and the checklist is clean.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements

## Notes

- An agent works on it on 2026-12-26.
- 2026-12-26: this paid step falls under the 1 limit of $25 for release 1 (E09-REQ-106) and needs no go of its own; it states its estimate before and its cost after.
- 2026-12-26, the 3 steps of E09-REQ-103 stand: the smoke in `.claude/skills/improve-question/SKILL.md`, step 6; the reading of real findings as useful, arguable or useless in `.claude/skills/run-eval/references/abstraction-review-runs.md`; the check of a new question against the book in `.claude/skills/improve-question/references/check-of-a-question.md`, named by step 5 of that SKILL.md.
- 2026-12-26, open: the clean checklist. `node .claude/skills/run-checklist/scripts/checklist.mjs` on the working tree: rules checks 0 defects, tests 6645 pass and 9 fail, none of them in a test of the 2 skills; 8 fail in `.claude/skills/run-checklist/tests/abstraction-review/` and 1 in `retired-words.test.mjs`, on a name in `LD.mjs` of the review scripts, while the tree holds uncommitted changes of other work.
- 2026-12-26, closed: the full checklist on the clean tree of 1ecc19b6 is clean, with rules checks 0 defects, tests 6695 pass and 0 fail, the fake run 217 pass and the decisions check 0 defects.
