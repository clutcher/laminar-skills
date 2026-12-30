---
id: 2
type: story
title: "The engine gives the stored messages of 3 present judges"
parent: epic-engine-is-ready
covers: [E01-REQ-04, E01-REQ-05, E01-REQ-06, E01-REQ-07, E01-REQ-09, E01-REQ-13]
invariants: [INV-1, INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [9]
refined: false
hitl: false
risk: high
---

# The engine gives the stored messages of 3 present judges

## Description

The class judge, the over-extraction judge and the judge of I/O paths of the code review are test inputs of the new engine. The engine writes their messages from the stored runs as the present engine does. They go live nowhere. Their inputs come from the converter, because the code review takes the new data structures only after the go of the user.

## Requirements

- **E01-REQ-04 — Inputs of a question:** The new engine shall give a question what it needs as text or as a file, prepared by scripts and reused.
- **E01-REQ-05 — Once for a run:** The new engine shall prepare something 1 time for a whole run, also with a model.
- **E01-REQ-06 — Any agent:** The new engine shall run a small question, a reader, a searcher or a free agent as a step, each with its tools.
- **E01-REQ-07 — Old answers:** The new engine shall take the answer form of a present judge as it is.
- **E01-REQ-09 — Batch:** The new engine shall ask about up to 12 abstractions in 1 message.
- **E01-REQ-13 — Changed file:** IF a file that a reader was given has changed, THEN the new engine shall not reuse the answer of that reader.
- **REQ-01 — Declarations:** The builder shall write the declaration of each enrichment that the 3 judges read, because the scripts of the code review write these enrichments only later.
- **REQ-02 — Converter:** The converter shall turn the stored files of a code review run into the new records and the enrichments of the 3 judges, and shall keep the stored ids. The numbers `U<n>` and the checks of a stored call shall stand only in the comparison, and in no record.
- **REQ-08 — Target of the loops:** The loops that reach an end method shall have the changed methods on the path of a loop and the end method as their target, each id 1 time. The end method shall be a record that is context only where nothing changed in it.
- **REQ-09 — Context in a target:** WHEN every record of a target is context only, the engine shall leave the target out. Else it shall ask about the target. No finding shall be reported on a record that is context only, narrowed or removed.
- **REQ-10 — Step of a judge:** A check file shall be able to give the keys of section 4 of the architecture: `listTargets`, `writeFile`, `batch`, `agent` and `answerSchema`. A check with none of them shall give the same calls as before. `afterAnyOf` shall work beside each of them. WHEN a target has several ids and its check gives a key that reads the fields of 1 record, the run shall stop before the plan is shown.
- **REQ-19 — Given file:** The engine shall name a given file by the hash of its text, so 2 checks never write over each other's file and a changed text gives a new call.
- **REQ-20 — Targets before the plan:** The targets of a check shall come only from what scripts made, and shall stand before the plan is shown.
- **REQ-11 — Batch:** Each target shall have its own call, hash and answer, and the engine shall send up to 12 open calls of the same question together. IF the answer has no part for a target, or names another target, THEN that call shall stay open and be asked again as any other call, and the others shall keep their answers.
- **REQ-12 — Second preparation:** The preparation of a run shall be able to ask a second time about what the first answer left out. IF something is still left out, THEN its target shall be not judged, with that reason. IF the preparation has no answer, THEN each step that reads what it owes shall have no answer either.
- **REQ-13 — Rank of a boundary:** The rank of a boundary shall be a word from the closed list of the architecture. The writer of a message shall turn it into the word of today.
- **REQ-14 — Changed lines:** The changed lines shall stand in 1 enrichment of the run, and `AbstractionChange` shall hold none.
- **REQ-15 — Failures of a test folder:** A folder of checks that is not shipped shall be able to add markers of failures. The shipped list and `findings.json` shall stay as they are.
- **REQ-16 — Finding by places:** A check shall be able to give the places of a finding itself, in place of numbers of shown fields.
- **REQ-17 — Estimate:** The plan shall count what is sent, with averages of tokens for each model.
- **REQ-18 — Name of a skill:** WHEN a file of abstractions is given and the name of a skill in it stands at the line `name:` of its front matter, the engine shall ask about it as a promise and not as a title. A file `SKILL.md` that is given as a document comes with story 1.12.
- **REQ-03 — Test judges:** WHEN the 3 test judges are compared, the new engine shall give their 325, 11 and 7 stored messages, with equal content of each file that a message names.
- **REQ-04 — Screen:** WHEN the screen is compared, the new engine shall give the 74 stored screen files.
- **REQ-05 — Unequal message:** IF a message differs, THEN the builder shall fix the cause before the next commit.
- **REQ-06 — Only tests:** The 3 judges shall run on the new engine only in the comparisons and the small evals.
- **REQ-07 — Each commit works:** WHILE the story is built, `abstraction-review` shall pass its tests after each commit.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-2` (Proof before payment), `INV-4` (Old path stays)
- Must not change: the code review and its agents, and the wording of each agent.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-04 to E01-REQ-07, E01-REQ-09 | 1 step for each kind of agent, 1 input about the run, 1 answer in the form of a present judge, 1 message about 12 abstractions | Each call is written and each answer is read | Script tests, at no model cost |
| E01-REQ-13 | 1 given file changed, 1 not changed | A new call for the first, the stored answer for the second | Script tests, at no model cost |
| REQ-01, REQ-02, REQ-08, REQ-14 | The stored runs of the 3 judges | Every enrichment passes the form check, and no 2 have the same name and target | Script run, at no model cost |
| REQ-09 | 1 target with a changed method and an end method that is context only, 1 with only the end method, 1 whose end method is the changed one; a finding on the end method that is context only | A call for the first, `given as context` for the second, 1 id in the third; a stop | Script tests, at no model cost |
| REQ-10 | Each new key beside `afterAnyOf`, with 1 branch that was not asked; 1 check with none of the keys; 1 schema with a word that the script does not check | The message is written; the hashes stay; a stop before the first call | Script tests, at no model cost |
| REQ-10, REQ-20 | `sees` on a check with a target of 2 ids; a check that asks for an enrichment of the preparation in `listTargets` | A stop before the plan is shown; nothing is there yet | Script tests, at no model cost |
| REQ-19 | 2 checks of 1 judge about 3 and 2 classes; 1 changed text | Each call reads its own class, 3 calls are asked; a new call | Script tests, at no model cost |
| REQ-11 | 25 classes, where the first has no answer and the answer names 1 other class wrong | Only these 2 are sent again, together; the others keep their answers | Script tests, at no model cost |
| REQ-12 | 1 end call that the first answer leaves out, 1 that both leave out | A second call for both; the second is not judged with its reason | Script tests, at no model cost |
| REQ-13 | 1 class with each word of the list, 1 with another word | The message shows the word of today; the form check stops | Script tests, at no model cost |
| REQ-15 to REQ-17 | 1 marker in a test folder; 1 finding with 2 places; 1 step on Sonnet and 1 on Haiku | The shipped list is the same; the report shows the places; the plan counts each with the averages of its model | Script tests, at no model cost |
| REQ-18 | 1 file of abstractions with a skill named at the line `name:`, 1 with a skill named at its heading | No title for the first, a title for the second | Script tests, at no model cost |
| REQ-03 to REQ-05 | The stored runs | 325, 11 and 7 equal messages and 74 equal screen files | Comparison command, at no model cost |
| REQ-06, REQ-07 | A review with no option; each commit | It runs on its present path; the tests pass | Script tests, at no model cost |

Verify: Done when a comparison at no model cost shows 325, 11 and 7 equal messages of the 3 judges and 74 equal screen files.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-engine-is-ready/epic-engine-is-ready.md, section Requirements
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, sections 3, 4 and 9, step 7
- source — docs/records/decisions.md, D524 (yy)

## Notes

- Decision: 2026-12-27 — this story held the whole extension of the engine. It keeps the 3 test judges, and stories 1.5 to 1.11 hold the rest.
- A file that an agent opens on its own is not seen by E01-REQ-13, so such an answer is reused only in its own run.
- Decision: 2026-12-28 — the story is in progress since that day, on the branch write/test-judges.
- Decision: 2026-12-28 — the story is done, landed as 1d56ad9e with the fixes of a review in 0d962115.
- What the comparison of the 3 judges proves is the writing and the sending of a message. It takes the targets, their order, the numbers `U<n>` and the checks from the stored run, as section 10 of the architecture says.
- The case of the verification table with 1 step for each kind of agent, checked 2026-12-28: it landed as 5df60d9c in `second-look`, whose 96 tests passed here: `plan`, `next` and `results` run a searcher and a free agent from their agent files.

### Evidence, checked 2026-12-28 on the branch write/review-any-abstraction

The tests under `.claude/skills/run-checklist/tests/abstraction-review/` and the comparison tests of `run-eval` ran here: 1,840 passed. The tests under `review-scripts/` with `test-judges-conversion`, `boundary-rank-of-a-stored-run` and `runs-of-judge-calls` ran here: 4,658 passed. `AS` is `plugins/laminar/skills/abstraction-review/scripts/`.

- Verify, REQ-03, REQ-04: `compare-judge-messages.mjs` gives 325 of 325, 11 of 11, 7 of 7 and 74 of 74 equal messages, as the builder reports; this check ran no comparison.
- E01-REQ-04, E01-REQ-05, REQ-12: `AS/ask/GivenFiles.mjs` and `AS/ask/Preparation.mjs`, covered by `given-files-and-batches` and `preparation-of-the-run`.
- E01-REQ-06, E01-REQ-07: `AS/ask/QuestionAgents.mjs` takes the agent of a step with its file, and `AS/checks/AnswerSchema.mjs` checks the answer form of a present judge.
- E01-REQ-09, REQ-11: `AS/ask/Sendings.mjs` and `AS/ask/BatchParts.mjs`, and `given-files-and-batches` and `listed-targets` send batches of 12.
- E01-REQ-13, REQ-19: a given file is named by the hash of its text, and `given-files-and-batches` asks a new call for a changed text.
- REQ-01, REQ-14: the declarations of the 3 judges stand under `review/scripts/enrichments/declarations/`, with the changed lines as 1 enrichment of the run, and `changed-lines-key` refuses them in a change.
- REQ-02, REQ-08: `test-judges/CodeRunConversion.mjs` writes the records and enrichments, keeps the stored calls in a file of the comparison only and makes an untouched end method context only, covered by `test-judges-conversion`.
- REQ-09, REQ-10, REQ-20: `listed-targets` covers targets of context only, the step keys and the stops before the plan, and `preparation-of-the-run` offers `listTargets` nothing of the preparation.
- REQ-13: `boundary-rank-of-a-stored-run` covers the closed list of ranks.
- REQ-15 to REQ-18: `enrichments-of-a-checks-folder`, `preparation-of-the-run`, `places-of-a-decision`, `cost-plan` and `heading-marks` cover them.
- REQ-05, REQ-07: the 9 comparisons of stored runs show no new difference and 600 random runs are equal, as reported, and the tests pass at the last commit. This check ran none at 1d56ad9e.
- REQ-06: the 3 test judges stand under `.claude/skills/run-eval/scripts/test-judges/`, which the plugin does not ship.
- The full checklist was clean in the worktree with 7,520 tests, as reported.
