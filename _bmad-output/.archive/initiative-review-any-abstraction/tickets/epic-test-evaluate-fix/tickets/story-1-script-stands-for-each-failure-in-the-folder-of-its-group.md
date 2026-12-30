---
id: 32
type: story
title: "1 script stands for each failure, in the folder of its group"
parent: epic-test-evaluate-fix
covers: [E09-REQ-65, E09-REQ-66, E09-REQ-67]
okrs: []
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [39]
refined: false
hitl: false
risk: high
---

# 1 script stands for each failure, in the folder of its group

## Description

`PF.mjs`, `UP.mjs` and `IM.mjs` hold the 5 checks as they ship after story 10.39, each check decides apart, and the review gives the same results as before.

The 5 check files become 3 scripts by section 1 of the step engine. The scripts and the agent files move into the folders of the group and the failure. No question changes its words. `UP.mjs` holds the chosen questions, so the example of `UP.mjs` in the architecture shows the form and not the questions.

## Requirements

- **E09-REQ-65 — 1 script for each failure:** Each of the failures Prediction Failure, Unnamed Part Failure and Incomplete Mental Model shall have 1 script, `PF.mjs`, `UP.mjs` and `IM.mjs`, that holds its checks with their questions, their order, their conditions and the functions that decide, and the scripts and the agent files shall stand in folders of the group, simplicity, and of the failure (D524 b, d).
- **E09-REQ-66 — Checks decide apart:** IF a question of 1 check of a script has no answer, THEN every other check of that script shall keep its result (D524 b).
- **E09-REQ-67 — Same results after the move:** WHEN the structure of D524 has replaced the 5 check files, the questions that ship at that time shall give the same messages and the same results on the stored abstractions files and answers as before it.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-10`
- Must not change: the text of a question, which has a wording-test record of its own.
- 1 shared workflow asks the open questions of all failures and names none (D524 e).
- Only the folder simplicity is made. Another group gets its folder with its first question (D524 d).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-65 | The checks folder | 3 scripts, no old check file, and no failure named in an engine module or in the workflow | Tests and a search |
| E09-REQ-66 | PF with no answer on the place of an inner abstraction, and an answer on the name | The finding on the name stands, and only the other check is not judged | Test |
| E09-REQ-67 | Stored abstractions files and answers | The same messages and results as before; call hashes may differ, because an agent name changes | Comparison by script, at no model cost |

Verify: Done when the comparison by script on the stored files shows no difference in a message or a result, the tests of the abstraction-review pass, and no file of the old form stands.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, parts 1, 5, 6, 9 and 10
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, section 7: what of the structure rests on evidence and what is a wish
- source — docs/records/decisions.md, D521, D524

## Notes

- Assumption: the stories 10.32, 10.33, 10.34 and 10.35 are, in this order, 1 change of the tree in 4 steps, 1 fresh agent for each. It starts after story 10.39 and runs beside the lists and the documents. The graders and the eval lines follow only in 10.35, so the main session commits after it, once the checklist is clean.
- The question `who-settles-the-name` belongs to no failure, so it stays in `every-check/` and gets no id. Story 10.33 changes it to 1 call.
- Assumption: until story 10.35, the key `checkId`, the call label and `--only` keep the ids of today, PF1, PF2, UP1, IM1 and IM2, because the graders and the eval lines read them. Each check of a script holds its id of today until then. The forms of the architecture, such as the label `UP/detailsAmongParts/<step>`, come with 10.35.
- Assumption: the setups under the test fixtures move to the new form too, because the loader reads only 1 form and no file of the old form stands. Their questions and their agent files keep their words.
- Story 10.39 settles the key `writeMessage` and the form of the 2 lists of a class, and this story carries both over as they ship.
- This story adds the vocabulary row for the script of a failure and corrects the rows `check file` and `check declaration`, before a shipped file uses the words.
- Open question: whether design is a group beside simplicity, correctness and performance. It blocks nothing here.
- Dropped: 2026-12-25 — D524 (n) changes the questions and the order of the checks, so a move with the same results is no longer 1 step. Stories 15.2 (loader and check names), 15.4 (UP.mjs), 15.6 (PF.mjs) and 15.7 (IM.mjs) replace it, and E09-REQ-65 to 67 moved to epic settled-engine. The text above stays as it was written.
