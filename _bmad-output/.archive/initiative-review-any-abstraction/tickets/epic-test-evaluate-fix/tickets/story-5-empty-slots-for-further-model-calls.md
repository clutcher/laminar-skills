---
id: 43
type: story
title: "5 empty slots for further model calls"
parent: epic-test-evaluate-fix
covers: [E09-REQ-69, E09-REQ-83, E09-REQ-84]
okrs: []
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: false
hitl: false
risk: medium
---

# 5 empty slots for further model calls

## Description

The engine has a place for a call that prepares something for all questions, for a call that decides, one that refutes and an agent that searches in the script of a failure, and for a review of the end results, and all 5 are empty.

Everything that the present code review does can move into this engine later, so the places for it stand now. A script starts a slot only where there is something to judge and reads its answer. This story fills no slot and measures nothing.

## Requirements

- **E09-REQ-69 — 5 slots for further calls:** The engine shall have 5 slots for further model calls, which are 1 that prepares something for all questions before the first one, 3 in the script of a failure, where a call decides from the answers, refutes an answer or a decision, or searches as an agent with tools, and 1 that reviews the end results of all failures and may add a section of its own to the report, and WHERE a slot is filled, a script shall start it only where there is something to judge and shall read its answer (D524 g).
- **E09-REQ-83 — Empty slots make no call:** WHILE a slot is empty, a run shall make no further call and shall give the same results as without the slot, and no story of this initiative shall fill one (D524 g).
- **E09-REQ-84 — The code review against the slots:** The table of the architecture that gives each agent of the present code review its place in the engine shall fit the slots as built, and each place that is missing shall be named there.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-10`
- No shipped script, agent file or setting fills a slot, and no ticket of this initiative does (D524 g).
- No agent file, prompt or model is written for a slot. The declarations of the tests are made up and stand under the tests.
- The workflow stays the shared one, and no engine module names a failure (D524 e).
- Must not change: any file of the code review (INV-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-69, prepare | A made-up declaration that prepares 1 answer for all questions | 1 call before the first question, and the questions of 2 failures see its answer | Test with stored answers |
| E09-REQ-69, decide | A made-up declaration on 1 abstraction with something to judge and 1 with nothing | 1 call for the first, none for the second, and the script reads the answer | Test with stored answers |
| E09-REQ-69, refute | A made-up declaration on an answer and on a decision | The call sees what it refutes, and the script reads its answer | Test with stored answers |
| E09-REQ-69, search | A made-up declaration of an agent with tools | The planned call names its tools, and the script reads its answer | Test with stored answers |
| E09-REQ-69, end results | A made-up declaration on the results of 2 failures, with a section of its own | 1 stage after all failures, which sees the results of both, and the report prints the section | Test with stored answers |
| E09-REQ-83 | The shipped scripts with all slots empty | The same calls, stages and results as before this story | Comparison by script, at no model cost |
| E09-REQ-84 | The table of the architecture against the slots as built | Each agent of the code review has a row that fits, and a wrong row is reported | Read |

Verify: Done when 1 test with a made-up declaration passes for each of the 5 slots, a run with empty slots makes no further call, and the table of the architecture was read against the slots as built.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, parts 1, 5, 6, 9 and 10
- source — docs/records/decisions.md, D521, D524

## Notes

- Assumption: the stories 10.32, 10.33, 10.43, 10.34 and 10.35 are, in this order, 1 change of the tree in 5 steps, 1 fresh agent for each. The graders and the eval lines follow only in 10.35, so the main session commits after it, once the checklist is clean.
- The table that shows which slot or question could take each agent of the present code review (the screens, the judges, the refuter, the verifier and the test plan), and what finds no place, stands in the architecture, section The step engine, part 5. It plans no move.
- Open question: the architecture proposes that the loader refuses a filled slot until the first one is built, while the proof of this story runs a made-up declaration in each slot. The architect settles which one holds before this story starts.
- The deciding questions that were tried reported too many clean lists, lost true findings or cost too much. A slot is filled when a measure shows its gain (D524 g).
- Dropped: 2026-12-25 — story 10.33 holds the 5 empty slots with their loader, their tests and the table of the architecture (E09-REQ-69, E09-REQ-83, E09-REQ-84). The tests that run a made-up declaration in each slot leave, because the architecture lets the loader refuse a filled slot. The text above stays as it was written.
