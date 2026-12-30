---
id: 26
type: story
title: "The text of loop, par, alt and opt reaches the message, and an answer arrow becomes a text"
parent: epic-settled-engine
covers: [E15-REQ-25]
okrs: []
invariants: [INV-7, INV-8, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The text of loop, par, alt and opt reaches the message, and an answer arrow becomes a text

## Description

A call inside `loop`, `par`, `alt` or `opt` carries `around`, a list of the word and its text from the outermost to the innermost, and an answer arrow becomes a text and no relation. The reader only copies the text and never says that something repeats.

**Files.**

- plugins/laminar/skills/abstraction-review/scripts/: SequenceLines.mjs, the reader of PlantUML and ask/MessageText.mjs

**Depends on:** nothing. **May run beside:** 15.2 to 15.8, 15.14, 15.29.

## Requirements

- **E15-REQ-25 — Text around a call:** WHEN a diagram holds `loop`, `par`, `alt` or `opt`, the message shall carry the texts around each call, and an answer arrow shall become a text and no relation.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-8`, `INV-10`
- Must not change: No file of the code review changes (INV-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-25 | A stored diagram with nested blocks, `else` and an empty condition | `around` for each call, the branch with its own text, the word alone for an empty one, no error | Run by hand at no model cost |
| Answer arrows | An answer inside an `alt` branch | A text and no relation, and no line listed as not read | Run by hand |

Verify: Done when a stored sequence diagram gives around for each call inside a block and no answer arrow stays unread.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, section 15
- source — docs/records/decisions.md, D524

## Notes

- The extraction of the stored diagrams changes, so frozen abstractions files are built again in phase 2.
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Done: `.claude/skills/run-checklist/tests/abstraction-review/branches-around-a-message.test.mjs` gives the text of each loop and choice around a message and reads an answer arrow as a text; `node --test` on `.claude/skills/run-checklist/tests/abstraction-review` and `.claude/skills/run-checklist/tests/rules` gives 2339 pass, 0 fail.
