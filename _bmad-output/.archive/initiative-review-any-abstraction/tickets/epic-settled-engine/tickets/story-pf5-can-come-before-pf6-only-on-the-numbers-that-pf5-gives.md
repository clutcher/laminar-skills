---
id: 3
type: story
title: "PF5 can come before PF6, only on the numbers that PF5 gives"
parent: epic-settled-engine
covers: [E15-REQ-03, E15-REQ-04]
okrs: []
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [2]
refined: true
hitl: false
risk: high
---

# PF5 can come before PF6, only on the numbers that PF5 gives

## Description

The loader allows a step on each inner part after a step on the whole, a new key chooses the inner parts that get a call, and a script of a failure can ask a question more than 1 time and take 1 end result. The default is 1 time, and no shipped step asks more.

**Files.**

- plugins/laminar/skills/abstraction-review/scripts/checks/CheckFolder.mjs
- plugins/laminar/skills/abstraction-review/scripts/ask/StageCalls.mjs and CostPlan.mjs

**Depends on:** 15.2. **May run beside:** 15.5 is not ready yet; 15.7, 15.8, 10.50, 10.51, 15.19.

## Requirements

- **E15-REQ-03 — PF5 before PF6:** The second check of Prediction Failure shall ask PF5 first and PF6 only for the inner abstractions whose numbers PF5 gives, and `decide` shall pair each answer by that number (D524 n).
- **E15-REQ-04 — Several times:** WHERE the script of a failure asks a question several times, the script shall take 1 end result from the answers (D524 k).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-10`

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-03 | A script with a step on the whole and then a step on the chosen inner parts, stored answer *2 of 3 parts* | `next` builds 1 call for each of the 2 numbers, and the answer is found by number | Run by hand with stored answers |
| E15-REQ-03, bound | `plan` on the same script | The bound counts the later step for every inner part | Run by hand |
| E15-REQ-04 | A step that asks 3 times | 3 calls and 1 end result from the script | Run by hand with stored answers |

Verify: plan accepts the order PF5 then PF6, and next builds 1 call for each number that PF5 gave.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, sections 5 and 8; _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, parts 1 and 2
- source — docs/records/decisions.md, D524

## Notes

- State on 2026-12-25: CheckFolder.mjs and StageCalls.mjs hold uncommitted edits of another builder, so a builder reads them first.
- The key names `shownInnerParts` and `timesAsked` are calls of the architecture.
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Done: `PF.mjs` asks PF6 after PF5 and only about the numbers that PF5 gives (`.claude/skills/run-checklist/tests/abstraction-review/placement.test.mjs`, `should ask where a reader looks only for the inner parts that the name does not describe`); `node --test` on `.claude/skills/run-checklist/tests/abstraction-review` and `.claude/skills/run-checklist/tests/rules` gives 2339 pass, 0 fail.
