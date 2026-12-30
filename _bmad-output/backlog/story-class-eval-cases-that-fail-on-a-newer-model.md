---
id: 193
type: story
title: "Class eval cases that fail on a newer model, and the suite before a release names that model"
after: []
refined: false
hitl: true
risk: medium
---

# Class eval cases that fail on a newer model, and the suite before a release names that model

## Description

6 eval cases on classes fail on Sonnet 5.6 with the new body and also with the released body of the class judge. They passed in an earlier suite, and the last earlier suite ran on Sonnet 5.5. The model change is the likely cause. It is not proven, because no call ran on the older model on equal inputs.

The runs made 12 calls with each body. An expected finding was raised in this number of the 12 calls:

| Case | Released body | New body |
| --- | --- | --- |
| collection-holder-that-also-logs-each-rental | 0 | 1 |
| data-named-type-books-carriers | 0 | 1 |
| merged-discount-with-unused-selector | 2 | 0 |
| partner-code-among-order-status-values | 0 | 0 |

A forbidden line was raised in this number of the 12 calls:

| Case | Released body | New body |
| --- | --- | --- |
| polling-state-holds-the-retries-of-a-carrier-scan | 11 | 12 |
| shell-functions-file-named-for-its-subject | 12 | 12 |

The same check covers these misses. Each failed once in 1 run, on a judge that the change did not touch:

- lifecycle-flags-with-a-guard
- `markPaid` with Protect the State, in `paid-time-beside-a-status-of-three-steps` and `paid-time-beside-a-status-that-only-says-paid`

The method case `unknown-region-named-on-the-region` raised its forbidden line on `Region#unknown` in 4 of 4 runs of 2026-12-24. It failed before 2026-12-24 too, so the newer model does not explain it.

The case `paid-time-set-when-the-order-is-paid` raised Protect the State on `markPaid` in the first suite of 2026-12-24. It failed with the same line in the suites of 2026-12-12 and 2026-12-16 on Sonnet 5.5 too, so the newer model does not explain it.

## Requirements

- **REQ-01 — Proof first:** The builder shall run each listed case on Sonnet 5.5 and on Sonnet 5.6 on equal inputs before any diagnosis.
- **REQ-02 — Other cause:** IF a case also fails on the older model, THEN the builder shall record that the model change does not explain that case.
- **REQ-03 — Diagnosis:** The builder shall diagnose each failing line from its stored answers by the skill test-agent-wording.
- **REQ-04 — General questions:** A change of wording shall ask a general question of the book.
- **REQ-05 — No case rule:** The changed text shall hold no rule for 1 case.
- **REQ-06 — Release decision:** The builder shall record a decision whether every judge type needs a suite on a new model before a release names it.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | Each listed case, both models, equal inputs | A count for each line on each model, and the cause stated as proven or not | Eval runs, record |
| REQ-03 | Each failing line | 1 sentence that says where the answer went wrong | Read the stored answers |
| REQ-04, REQ-05 | Each changed body | General questions only | Read, and the A/B record |
| REQ-06 | The decisions record | An entry with the decision and its reason | Read |

Verify: Done when a run of each listed case on the older and the newer model on equal inputs is recorded, each line has a diagnosis from its stored answer, and a decisions record entry says whether every judge type needs a suite on a new model before a release names it.

## References

- context — .claude/skills/test-agent-wording/SKILL.md, section 2
- context — plugins/laminar/agents/review/simplicity/judge-class.md
- related — _bmad-output/backlog/story-hold-a-release-of-an-agent-wording-change-until-its-suite-pa.md

## Notes

- 2026-12-24: filed; not scheduled.
- Open question: does every judge type need a suite on a new model before a release names it.
- Cost: the runs are paid and need the go of the person who runs the session.
- 2026-12-30 — related: story 3.19 of the initiative one-shot reads this ticket. It stays here and is not taken in.
