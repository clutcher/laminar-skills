---
id: 8
type: story
title: "The text questions carry the ids EA1 to EA8"
parent: epic-settled-engine
covers: [E15-REQ-11]
okrs: []
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [1]
refined: true
hitl: false
risk: low
---

# The text questions carry the ids EA1 to EA8

## Description

Each question that reads a text into abstractions gets its id with the marker EA, in the order of section 2 of the flows, and no question changes its words. The manifest follows in story 15.9.

**Files.**

- plugins/laminar/agents/abstraction-review/find-abstractions/: the 8 agent files renamed with EA1 to EA8
- plugins/laminar/skills/abstraction-review/scripts/extract/document/text/ where a script names an agent

**Depends on:** 15.1. **May run beside:** 15.2, 15.3, 15.4, 15.6, 15.7, 10.50, 10.51, 15.19.

## Requirements

- **E15-REQ-11 — Ids of the text questions:** Each question that reads a text into abstractions shall carry an id with the marker EA, EA1 to EA8 (D524 n).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-10`

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-11 | The text stages of a stored document | Each call names an agent with its EA id, and the messages are unchanged | Run by hand, at no model cost |

Verify: The 8 agent files carry EA1 to EA8 and the text stages name them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, section 2
- source — docs/records/decisions.md, D524

## Notes

- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Done: the 8 agent files under `plugins/laminar/agents/abstraction-review/find-abstractions/` start with EA1 to EA8, and `plugins/laminar/skills/review/scripts/document/abstractions/text/TextQuestions.mjs` names all 8.
