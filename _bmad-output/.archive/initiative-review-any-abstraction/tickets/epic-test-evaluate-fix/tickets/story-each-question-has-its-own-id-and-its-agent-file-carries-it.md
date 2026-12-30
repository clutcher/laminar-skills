---
id: 34
type: story
title: "Each question has its own id, and its agent file carries it"
parent: epic-test-evaluate-fix
covers: [E09-REQ-10, E09-REQ-70]
okrs: []
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [33]
refined: false
hitl: false
risk: medium
---

# Each question has its own id, and its agent file carries it

## Description

Every question of a failure has 1 id such as UP3, and its agent file, the plugin manifest, the guide and the rules checks use it.

An id names 1 prompt and no longer a check of several questions. The agent files get their new names, `plugin.json` lists them, and the rules check on question agents holds the form. No question changes its words.

## Requirements

- **E09-REQ-10 — Record after a change:** IF a question or an agent body changes after its wording-test record, THEN the record shall be made again.
- **E09-REQ-70 — 1 id for 1 question:** Each question of a failure shall have 1 id, the marker of the failure and a number, the name of its agent file shall start with that id, and the rules check shall report a question with no id, an id on 2 questions and a file outside the folder of its failure (D524 a, d).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-10`
- Must not change: the text of a question.
- Must not change: a wording-test record, a decisions entry or a written ticket, which keep the old names as history.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-70 | The agent files, the scripts and `plugin.json` | 1 id for each question of a failure, the same in the script and in the file name | Rules check `question-agents` |
| E09-REQ-70, defects | A question with no id, 1 id on 2 questions, a file in the wrong folder | 1 defect each | Tests of the rules check |
| E09-REQ-10 | A moved agent file with the same text | The commit gate accepts it with its record, or asks for a new record | Commit gate |

Verify: Done when the rules check passes on the tree and reports each of the 3 planted defects, and a search finds a check id of the old form only in records, in written tickets and in the eval files that story 10.35 changes.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, parts 1, 5, 6, 9 and 10
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, sections 2 and 7: the exact text of each question, and what the ids rest on
- source — docs/records/decisions.md, D521, D524

## Notes

- Assumption: the stories 10.32, 10.33, 10.34 and 10.35 are, in this order, 1 change of the tree in 4 steps, 1 fresh agent for each. It starts after story 10.39 and runs beside the lists and the documents. The graders and the eval lines follow only in 10.35, so the main session commits after it, once the checklist is clean.
- An id may go to a new question, also after a release (D524 a), so no number is kept free.
- Open question: whether a moved agent file with an equal body keeps its wording-test record. The commit gate finds a record by the path of the agent file, so today each moved file asks for a new paid record, and about 20 files move. The proposal is that an equal body keeps its record. It is ruled before this story closes, and the skill test-agent-wording then says it.
- Assumption: the numbers of the architecture hold for PF and IM, and the numbers of UP follow the order of the chosen questions in `UP.mjs`. The builder writes the table of each id with its question into this ticket before a file is renamed.
- Decision: 2026-12-25 — story 10.39 comes before the new structure, so only questions that stay get ids.
- This story corrects the vocabulary row `check id`, which says that an id names a check and is never renamed, and adds the row for the id of a question (D524 a).
- Dropped: 2026-12-25 — Each script story renames its own agents (15.4, 15.6, 15.7, 15.8), and story 15.9 holds the manifest, the rules check and E09-REQ-70 with the ids of EA too. The text above stays as it was written.
