---
id: 3
type: story
title: "Grade To consider items against forbidden lines"
parent: epic-stable-eval-suite
after: []
refined: true
hitl: false
risk: medium
---

# Grade To consider items against forbidden lines

## Description

A ruling decides whether the grader grades To consider items against forbidden lines, and the grader and the evals README follow it.

## Requirements

- **REQ-01 — Ruling:** the decider shall record whether the grader grades To consider items against `Must not appear` and `Any other finding`.
- **REQ-02 — Grader:** `plugins/laminar/evals/grade.mjs` shall grade To consider items as the ruling says.
- **REQ-03 — README:** the evals README shall describe the grade of To consider items as the ruling says.
- **REQ-04 — Test:** a grader test shall hold a To consider item that a forbidden line names, with the grade the ruling gives.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | The decisions record | An entry rules the question | Read |
| REQ-02, REQ-04 | A case with a forbidden line and a run whose To consider item matches it | The grade the ruling gives | Grader test |
| REQ-03 | The evals README | Its rows agree with the ruling | Read |

Verify: The ruling is recorded and the grader follows it.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-stable-eval-suite/epic-stable-eval-suite.md
- source — docs/records/decisions.md, D350

## Notes

- Triage hint (the Analyst's proposal, priority medium; not a decision): drop, because it improves the review suite and its gates, which the one-shot measure does not read.
