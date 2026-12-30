---
id: 4
type: story
title: "UP.mjs asks UP1 first, stops on a group, and else asks the other 4 at once"
parent: epic-settled-engine
covers: [E09-REQ-77, E09-REQ-85, E15-REQ-05, E15-REQ-06, E15-REQ-07]
okrs: []
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [3]
refined: true
hitl: false
risk: high
---

# UP.mjs asks UP1 first, stops on a group, and else asks the other 4 at once

## Description

`UP.mjs` holds the settled flow of D524 (n). UP1 runs first. A group that the rules of the script leave is a finding, and the flow stops. Else UP2 to UP5 run at the same time. The question whether each entry belongs at all leaves. The flow runs on every abstraction with a name and 2 or more inner abstractions, from code, a document or a list, and a class goes through it as 2 lists.

**Texts.** The questions are the measured texts of the arms that the flows name for UP1 to UP5, with no new word. The groups join by the rule of the architecture, and groups that share only 1 entry stay 2 parts.

**Files.**

- scripts/checks/ and scripts/results/ of abstraction-review, where a check runs once for each list of a class and each list has its own result
- plugins/laminar/skills/abstraction-review/analyse-abstractions/simplicity/unnamed-part-failure/UP.mjs (new) and plugins/laminar/skills/abstraction-review/analyse-abstractions/UP1.mjs (delete)
- plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/unnamed-part-failure/: UP1 to UP5 (new); the 5 old agents leave or stand apart under another name where a setup still needs them
- plugins/laminar/skills/abstraction-review/scripts/ask/ only where the 2 lists of a class or the neutral message need it

**Depends on:** 15.3. **May run beside:** 15.6, 15.7, 15.8, 10.50, 10.51, 15.19.

## Requirements

- **E09-REQ-77 — The flow of UP:** The script of the unnamed part failure shall ask UP1 first, stop with a finding where the rules of the script leave a group, and else ask UP2 to UP5 at the same time; the question whether each entry belongs at all shall leave (D524 n).
- **E09-REQ-85 — Every question is generic:** Every question of the first version shall run on every abstraction that holds enough for it, and `plan` shall print more than 0 calls for 1 generic list and for 1 document, at no model cost (D524 c).
- **E15-REQ-05 — 2 lists of a class:** The script of the unnamed part failure shall give a class as 2 lists, its public methods and its public fields, and each list shall go through the flow alone (D521 z).
- **E15-REQ-06 — Neutral message:** The messages of UP shall put the same words around the list for every source and shall hold no instruction.
- **E15-REQ-07 — 1 shared entry:** IF 2 groups of UP share only 1 entry, THEN the script shall keep them as 2 parts (D524 n).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-10`

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-77 | Stored answers where UP1 gives a group, and where it gives none | A finding and no further call; else 4 calls in 1 stage | Run by hand with stored answers |
| E09-REQ-85 | `plan` on a class, a folder, a generic list and a document | More than 0 calls for each | `plan`, at no model cost |
| E15-REQ-05 | A class with public methods and public fields | 2 lists, each with its own result, and no private field | Run by hand |
| E15-REQ-06 | The messages of a class and of a list of a document | The same words around the list, no instruction | Read |
| E15-REQ-07 | 2 groups that share 1 entry | 2 parts | Run by hand |

Verify: plan prints calls for a class, a folder, a generic list and a document, and results follows the rules of the flow on stored answers.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, section 4; _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, part 1
- source — docs/records/decisions.md, D524

## Notes

- This story takes the place of stories 10.39 and the unnamed part share of 10.32.
- The line *Answer only about these entries* of the measured message moves into the agent file of UP2, and the question is measured again in phase 2.
- The 2 lists of a class follow form 1 of the architecture, a split by type, so no script names a class.
- Open question: what happens to 2 groups that share 2 or more entries and are not equal; D524 (n) rules only 1 shared entry. Until a ruling the script joins only what the architecture states.
- Open question: the setups ask `writeMessage` of their own; it stays only where the neutral message needs it.
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Dropped: D524 (mm) replaces the flow that asks UP1 first and stops on a group (D524 (n)). UP ships with its 6 questions asked at once and another join.
