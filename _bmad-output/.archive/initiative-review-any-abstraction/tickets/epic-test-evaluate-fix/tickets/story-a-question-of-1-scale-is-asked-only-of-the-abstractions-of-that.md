---
id: 33
type: story
title: "A question of 1 scale, a question asked once, and 5 empty slots in the engine"
parent: epic-test-evaluate-fix
covers: [E09-REQ-68, E09-REQ-69, E09-REQ-83, E09-REQ-84, E09-REQ-89]
okrs: []
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [32]
refined: false
hitl: true
risk: medium
---

# A question of 1 scale, a question asked once, and 5 empty slots in the engine

## Description

A question can name a scale, such as a folder, and is asked only of it beside the generic questions, every question is asked 1 time, and the engine has 5 empty slots for further model calls.

The loader learns 3 things. The first is the key for the scale of a question, and it refuses an unknown scale. The questions that the ruling of story 10.31 keeps for 1 scale take this key in place of a condition of their own. The second is a key for how many times a question is asked, with 1 as the default. The third is the 5 slots of the architecture, section The step engine, part 5, which stay empty: everything that the present code review does can move into this engine later, so the places for it stand now.

## Requirements

- **E09-REQ-68 — Matching by scale:** WHERE a question names a scale, the engine shall ask it only of an abstraction of that scale, and every generic question shall still be asked of that abstraction (D524 c).
- **E09-REQ-69 — 5 slots for further calls:** The engine shall know 5 slots for further model calls, which are 1 that prepares something for all questions before the first one, 3 in the script of a failure, where a call decides from the answers, refutes an answer or a decision, or searches as an agent with tools, and 1 that reviews the end results of all failures and may add a section of its own to the report. The loader shall accept each slot empty, and IF a script fills one, THEN the loader shall stop and name the slot, until the first filled slot is built (D524 g).
- **E09-REQ-83 — Empty slots make no call:** WHILE a slot is empty, a run shall make no further call and shall give the same results as without the slot, and no story of this initiative shall fill one (D524 g).
- **E09-REQ-84 — The code review against the slots:** The table of the architecture that gives each agent of the present code review its place in the engine shall fit the slots as built, and each place that is missing shall be named there.
- **E09-REQ-89 — Each question asked once:** The engine shall ask a question 1 time by default, and WHERE the script of a failure asks for more times, the script shall take 1 end result from the answers. Every question of this review shall be asked 1 time, `who-settles-the-name` included (D524 k, D523 k).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-10`
- Must not change: which generic questions run on an abstraction.
- A document gives abstractions with no scale, so every generic question still runs on them (D503).
- No made-up declaration runs in a slot. The frame with tools, the second pass of `results` and the prompts are built with the first slot that needs them.
- No shipped script, agent file or setting fills a slot or asks a question more than 1 time, and no engine module names a failure (D524 e, g, k).
- Must not change: any file of the code review (INV-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-68 | A test script with a question for folders, on a folder, a class and a heading of a document | Only the folder gets the question, and all 3 get the generic ones | Test |
| E09-REQ-68, wrong scale | A question that names a scale outside the type list | The loader stops and names the script and the question | Test |
| E09-REQ-69, empty | Each of the 5 slots empty, and left out | The loader accepts it | Test |
| E09-REQ-69, filled | Each of the 5 slots filled, 1 at a time | The loader stops and names the slot | Test |
| E09-REQ-83 | The shipped scripts with all slots empty | The slots change no output and no number of calls | Comparison by script, at no model cost |
| E09-REQ-84 | The table of the architecture against the agents of the present code review | Each agent has a row with its place, and a missing place is named | Read |
| E09-REQ-89, default | A step that names no number, and the shipped scripts | 1 call for each | Test |
| E09-REQ-89, several times | A test script that asks a question 3 times | 3 calls, and the script takes 1 end result from the 3 answers | Test with stored answers |
| E09-REQ-89, the name | `who-settles-the-name` on stored runs, with the first stored answer of each 3 | 1 call for each name, and a list of each result that differs from the one with 3 answers | Comparison by script, at no model cost |

Verify: Done when the tests above pass, `plan` and `results` on the shipped scripts give the same output as before this story apart from the question on the name, which is asked 1 time, and the table of the architecture has a place for each agent of the present code review.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, parts 1, 5, 6, 9 and 10
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, sections 3, 4 and 7: the choice of questions by kind, the repeats, the deciding agent and the checks of a finding, and what the slots rest on
- source — docs/records/decisions.md, D521, D524
- source — .claude/rules/review-scripts.md, section 1, what a message of a call may hold

## Notes

- Assumption: the stories 10.32, 10.33, 10.34 and 10.35 are, in this order, 1 change of the tree in 4 steps, 1 fresh agent for each. It starts after story 10.39 and runs beside the lists and the documents. The graders and the eval lines follow only in 10.35, so the main session commits after it, once the checklist is clean.
- Open question: whether the scale and the needs of a question stand in the script of the failure or in the header of its agent file (D524 c; open question 9 of the architecture shows both forms). Both are possible, and each fact has 1 home. This story waits for the ruling, because the answer decides which reader is built. The order, the conditions and the decision stay in the script in both forms.
- Decision: 2026-12-25 — story 10.43 is part of this story, because both only teach the loader a key. The tests with a made-up declaration in each slot leave, because they need the whole feature with no user of it.
- Decision: 2026-12-25 — D524 (k) and D523 (k): the question on the name is asked 1 time in place of 3. The change stands in this story and not in 10.32, because 10.32 must keep every result. Today `scripts/checks/NameQuestion.mjs` holds the 3 times and the rule of 2 equal answers, and `reference.md` of the skill names both.
- The 3 slots of a check are `decision`, `refutation` and `search`, and the 2 of the run are `preparation` and `review` in `Run.mjs`. The loader reads `Run.mjs` where a checks folder holds it, and a folder without it has these 2 slots empty.
- The table that shows a place for each agent of the present code review stands in the architecture, section The step engine, part 5. It plans no move. Its 1 stated gap is the application as the subject of the test plan.
- The deciding questions that were tried reported too many clean lists, lost true findings or cost too much. A slot is filled when a measure shows its gain (D524 g).
- This story adds the vocabulary rows for the slot, the generic question and the question of 1 scale, before a shipped file uses the words.
- Dropped: 2026-12-25 — Its 3 parts are settled. The question on the name leaves (story 15.1, E09-REQ-89). The scale stands in the script and the first version has no question of 1 scale, so E09-REQ-68 moved to backlog 228 and no key is built. The 6 slots stay empty with no key and no code (story 15.2, E09-REQ-69, 83 and 84). Asking more than 1 time stands in story 15.3. The text above stays as it was written.
