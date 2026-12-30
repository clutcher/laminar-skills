---
id: 12
type: story
title: "A check finds a business rule that a screen or a pass-through part decides"
parent: epic-settled-engine
covers: [E15-REQ-15]
okrs: []
invariants: [INV-7, INV-8, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [2, 25]
refined: true
hitl: false
risk: high
---

# A check finds a business rule that a screen or a pass-through part decides

## Description

`LD.mjs` asks whether a screen, or a part that only passes data on, decides a rule of the business (Leaked Details). It runs on each decision that the source states, and LD1 is not asked where the source gives the decider. The check gives no question to the writer.

**Files.**

- plugins/laminar/skills/abstraction-review/analyse-abstractions/design/leaked-details/LD.mjs (new)
- plugins/laminar/agents/abstraction-review/analyse-abstractions/design/leaked-details/: LD1 to LD3 (new)

**Depends on:** 15.2, 15.25. **May run beside:** 15.11, 15.13, 15.14, 15.26 to 15.29.

## Requirements

- **E15-REQ-15 — Business rule in a screen or a pass-through part:** The review shall give a finding where a screen, or a part that only passes data on, decides a business rule (D524 o).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-8`, `INV-10`
- Must not change: No file of the code review changes (INV-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-15 | Stored answers: a screen, a rule of the business | A finding with the sentence of section 13 | Run by hand with stored or fake answers, at no model cost |
| Clean twin | A check of input, a look, an offer of an act | No finding | Run by hand with stored or fake answers, at no model cost |
| Decider given | A decision with a column `owner` | No call of LD1 | `plan` and run by hand |

Verify: Done when `plan`, `next` and `results` run by hand with stored answers give the finding, and the clean twin gives none.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, sections 13 and 15
- source — docs/records/decisions.md, D524

## Notes

- Core operations and rebuilt values are left out, because only code shows them; the 7 eval cases on them count as not checked (stories 15.20 and 10.45).
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Done: the run of the eval documents of release 0.80.3 (pull request 16; grades local, not published) keeps the planted business rule of the fabric shop document and reports its 2 clean twins as clear; `.claude/skills/run-checklist/tests/abstraction-review/rule-in-the-wrong-part.test.mjs` passes. The same run misses 1 planted rule of the toy shop document, which is a measure and no condition of this story.
