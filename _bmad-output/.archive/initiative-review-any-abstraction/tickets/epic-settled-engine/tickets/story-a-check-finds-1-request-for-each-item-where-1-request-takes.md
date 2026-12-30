---
id: 13
type: story
title: "A check finds 1 request for each item where 1 request takes all"
parent: epic-settled-engine
covers: [E15-REQ-16]
okrs: []
invariants: [INV-7, INV-8, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [2, 25, 26]
refined: true
hitl: false
risk: high
---

# A check finds 1 request for each item where 1 request takes all

## Description

`LI.mjs` asks whether a caller sends 1 request for each item where 1 request takes all (Looped I/O). All calls of 1 caller go into 1 message, a script checks that the words of a *no* stand in the source, and 1 caller gives 1 finding.

**Files.**

- plugins/laminar/skills/abstraction-review/analyse-abstractions/performance/looped-io/LI.mjs (new)
- plugins/laminar/agents/abstraction-review/analyse-abstractions/performance/looped-io/: LI1 to LI3 (new)

**Depends on:** 15.2, 15.25, 15.26. **May run beside:** 15.11, 15.12, 15.14, 15.27, 15.28, 15.29.

## Requirements

- **E15-REQ-16 — 1 request for each item:** The review shall give a finding where an abstraction makes 1 request for each item and 1 request takes all (D524 o).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-8`, `INV-10`
- Must not change: No file of the code review changes (INV-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-16 | Stored answers: 1 for each item, another system, yes | 1 finding for the caller | Run by hand with stored or fake answers, at no model cost |
| Clean twin | 1 for all items, or the same program | No finding and no further call | Run by hand with stored or fake answers, at no model cost |
| Words not found | A *no* whose words the source does not hold | To consider | Run by hand with stored or fake answers, at no model cost |
| Needs | An abstraction with no `calls` | No call | `plan` |

Verify: Done when `plan`, `next` and `results` run by hand with stored answers give the finding, and the clean twin gives none.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, sections 12 and 15
- source — docs/records/decisions.md, D524

## Notes

- Source of the rules: the judge of the I/O paths and the screen of I/O, read only.
- Open point 7 of the flows: where the source says the other side takes only 1 item, the check passes.
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Done: the run of the eval documents of release 0.80.3 (pull request 16; grades local, not published) gives the finding on the planted 1 request for each item in 3 documents and reports the clean lines as clear or to consider; `.claude/skills/run-checklist/tests/abstraction-review/one-request-for-each-item.test.mjs` passes.
