---
id: 39
type: story
title: "The chosen questions take the place of the questions of UP1"
parent: epic-test-evaluate-fix
covers: [E09-REQ-09, E09-REQ-10, E09-REQ-63, E09-REQ-77]
okrs: []
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [31]
refined: false
hitl: true
risk: high
---

# The chosen questions take the place of the questions of UP1

## Description

The review asks the questions that the trials chose, on code, lists and documents alike, and the old questions of UP1 no longer ship.

The trial of story 10.31 chooses, and the maintainer gives the ruling before this story. This story writes the winner into the present check file `UP1.mjs`, into the agent files and into the guide, and it ships the 2 lists of a class. The new structure and the ids follow in the stories 10.32 to 10.35, so only questions that stay get ids.

## Requirements

- **E09-REQ-09 — Wording-test record:** The agent of each question, those of the text questions and of `which-tests-contradict-it` included, shall have a wording-test record before the branch lands.
- **E09-REQ-10 — Record after a change:** IF a question or an agent body changes after its wording-test record, THEN the record shall be made again.
- **E09-REQ-63 — 2 lists of a class:** The present engine shall give the questions the public methods and the public fields of a class as 2 lists: a public method that only returns a field stands in the list of the methods, a private member stands in neither, and no question sees a method and a field in 1 list (D521 z).
- **E09-REQ-77 — Chosen questions in place of UP1:** WHEN the trial of E09-REQ-64 has its ruling, the chosen questions shall take the place of the questions of UP1 in the script that ships the check, in the agent files and in the guide, and each old prompt that a setup still needs shall stand apart under another name.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-10`
- Must not change: a word of a question after its measure.
- The ruling of story 10.31 on which questions are generic ships here, so a generic list and a document get calls.
- The old questions of UP1 stay as a setup of the tests, because story 10.24 compares with them.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-77 | The known lists with the stored answers of the chosen setup | The shipped script gives the messages and results of the setup | Comparison by script, at no model cost |
| E09-REQ-77, reach | `plan` with the shipped check on a class, a folder, a generic list and a document | More than 0 calls for each | `plan`, at no model cost |
| E09-REQ-63 | A class with public methods and public fields | 2 lists, each with its own result, so a missing answer on 1 leaves the finding on the other | Test |
| E09-REQ-77, guide | The question lines of the guide | Byte for byte the first lines of the agent files | Rules check `guide-records` |
| E09-REQ-09, E09-REQ-10 | Each new agent file | A wording-test record that the commit gate accepts | Commit gate |

Verify: Done when the comparison shows no difference between the shipped script and the measured setup, the guide lines match, each new question has its record, and the checklist is clean.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, parts 1, 5, 6, 9 and 10
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, sections 2, 3, 4 and 6: the exact texts, the joined forms, what fell, and what must change before a question ships
- source — docs/records/decisions.md, D521, D524

## Notes

- Decision: 2026-12-25 — this story comes before the new structure, so it writes into `UP1.mjs` and not into `UP.mjs`, and no question that leaves gets an id.
- The stories 10.37 and 10.38 hold nothing up. A question of theirs that a later ruling keeps is added after its own measure.
- Open question: the form of the 2 lists of a class, which this story settles. Form 1: the check runs once for each list, and a script splits the inner abstractions by type, so no script names a class. The architecture proposes it (section The step engine, part 1). Form 2: the fields `publicMethods` and `publicFields`, each seen by steps of its own, as in the setups of story 10.30. It names a class in the check.
- Open question: whether the key `writeMessage` stays, with which a step writes its own message. The setups of story 10.30 use it, while the architecture says that no step has a printer of its own. Where the key goes, the messages change, and the questions are measured again before they ship. The architecture follows the ruling.
- 1 message of the setup on Haiku holds the line "Answer only about these entries". This is an instruction, and `.claude/rules/review-scripts.md`, section 1, allows none in a message of a shipped check. Where this question ships, the line moves into its agent file, and the question is measured again.
- Each new question names its definitions in its own text, or needs none, because D521 (u) counts a missing definition among the things that a small question lacks.
- Open question: the model of a question, Haiku or Sonnet (OQ-26 of the PRD). The ruling after story 10.31 decides it; without one the questions ship on Haiku (D521 u).
- Dropped: 2026-12-25 — D524 (n) rules the questions and the order of UP, so no trial chooses them. Story 15.4 writes them into UP.mjs with the 2 lists of a class and E09-REQ-77, story 15.10 the guide, and story 10.3 the wording-test records (E09-REQ-09 and 10). The text above stays as it was written.
