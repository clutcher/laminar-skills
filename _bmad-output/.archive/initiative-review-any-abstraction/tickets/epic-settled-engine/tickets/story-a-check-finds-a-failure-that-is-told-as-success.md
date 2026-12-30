---
id: 11
type: story
title: "A check finds a failure that is told as success"
parent: epic-settled-engine
covers: [E15-REQ-14]
okrs: []
invariants: [INV-7, INV-8, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [2, 25, 26]
refined: true
hitl: false
risk: high
---

# A check finds a failure that is told as success

## Description

`FF.mjs` asks, when something goes wrong, whether the one who waits learns it (Fail Fast). The 4 questions, their order, their early ends and the sentence of the finding are those of section 11. The manifest follows in story 15.9 and the guide in 15.10.

**Files.**

- plugins/laminar/skills/abstraction-review/analyse-abstractions/correctness/fail-fast/FF.mjs (new)
- plugins/laminar/agents/abstraction-review/analyse-abstractions/correctness/fail-fast/: FF1 to FF4 (new)

**Depends on:** 15.2, 15.25, 15.26. **May run beside:** 15.12, 15.13, 15.14, 15.27, 15.28, 15.29.

## Requirements

- **E15-REQ-14 — Failure told as success:** The review shall give a finding where an abstraction tells a failure as success (D524 o).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-8`, `INV-10`
- Must not change: No file of the code review changes (INV-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-14 | Stored answers for a failure told as a normal result that is not true, and for nothing where somebody goes on | A finding that cites its numbers and stands on the abstraction of the cited line | Run by hand with stored or fake answers, at no model cost |
| Clean twin | Answers *that it failed* or *that a part is missing* | No finding and no further call | Run by hand with stored or fake answers, at no model cost |
| Needs | An abstraction with no `textsInside` | No call | `plan` |

Verify: Done when `plan`, `next` and `results` run by hand with stored answers give the finding, and the clean twin gives none.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, sections 11 and 15
- source — docs/records/decisions.md, D524

## Notes

- Source of the rules: the judge of prevention of the code review, read only, by the table of exceptions of section 11.
- The questions are a proposal that no model was asked; phase 2 measures them.
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Done: the run of the eval documents of release 0.80.3 (pull request 16; grades local, not published) gives the finding on the planted failures told as success and reports the clean lines as clear, by `plan`, `next` and `results`; `.claude/skills/run-checklist/tests/abstraction-review/failure-told-as-success.test.mjs` passes.
