---
id: 9
type: story
title: "A call and a result name what is judged as 1 thing"
parent: epic-engine-is-ready
covers: [E01-REQ-01, E01-REQ-02, E01-REQ-10]
invariants: [INV-1, INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [8]
refined: false
hitl: false
risk: high
---

# A call and a result name what is judged as 1 thing

## Description

5 methods that are judged together are 1 thing, and 12 classes that are sent in 1 screen message are 12 things, each with a call of its own. Today a call has 1 target text and cannot say which. The call, the result of a check and the finding get the target of story 1.7, which holds 1 or more ids. A call about a part of a text has no target. A check result is what 1 check found on 1 target.

## Requirements

- **E01-REQ-01 — Forms kept:** The new engine shall keep fixed forms for the input and the answer, an id for each question and 1 script for each failure.
- **E01-REQ-02 — Subjects:** The new engine shall ask about 1 abstraction, about several abstractions that the script of the failure picks, or about a decision, and shall report each in 1 place.
- **E01-REQ-10 — Ends:** The new engine shall end each judgment as failure, no failure, question to the author, or not checked with its reason.
- **REQ-01 — 2 problems:** WHEN 2 findings of 1 check on the same target name no keeper and share no citation, the engine shall keep 2 findings.
- **REQ-02 — 1 target:** A call shall hold 1 target with 1 or more ids, and its inner part where a question asks about 1. A call about a part of a text shall hold none, and the text stage shall keep that part beside the call.
- **REQ-15 — Shared call:** WHEN 2 targets have the same message, the engine shall ask 1 call with the target and the label of the first, and each check shall find the answer by the hash. The same holds for 2 findings with 1 message of the second look: each shall get its own attempt and verdict.
- **REQ-16 — Text of a target:** The key `abstraction` of an answers file shall stay the id, or `<id> inner part <n>` for an inner part, and `reference.md` shall say so.
- **REQ-17 — Order:** Results and findings shall stand in the order of section 4 of the architecture.
- **REQ-18 — Id of a finding:** A script shall number the findings after every check has its result, first those of the check results and then the joined ones, and no file outside the run shall hold such an id.
- **REQ-19 — Plan:** The plan shall name each pair by its check and its target, and a pair that is not asked by its reason.
- **REQ-03 — States:** A check result shall have 1 of 5 states: fail, to consider, pass, not judged, not asked.
- **REQ-12 — Worked out:** The engine shall work out the state by the 5 rules of section 4 of the architecture, and no script shall set it.
- **REQ-13 — Join:** The engine shall join findings by the 4 rules of section 4 of the architecture, and shall change no finding by it but for the id of the finding that took it in.
- **REQ-14 — Joined findings:** The file of the results shall hold the findings that the join made in a list of their own, `joinedFindings`, and shall make one only where it says something else than its 1 member.
- **REQ-04 — Reason:** IF a check result is not judged or not asked, THEN it shall hold a reason from 1 closed list. The reason of a narrowing shall hold the text of the line and its file.
- **REQ-05 — Absent:** The state `absent` shall leave the engine. The grader of the documents and the measure of the flips shall each hold a word of their own for a pair that is not in the run.
- **REQ-06 — Finding on a part:** WHEN a finding on several abstractions names 1 of them, the finding shall keep all ids of its target and name the 1 in the place of the report.
- **REQ-07 — Same hash:** WHEN a call is given no file, its hash shall equal the hash of the stored call.
- **REQ-08 — Converter:** WHEN a call or a result changes its form, the converter of the stored runs shall gain the part that turns the stored form into the new one. The call records of the text stages keep their stored form, because the engine reads only their answers, by the hash.
- **REQ-09 — Equal calls:** WHEN the engine command of story 1.5 runs, the new engine shall give equal calls for the 12 document runs and the 308 stored code runs.
- **REQ-10 — Equal reports:** WHEN the engine command compares the results, each report and each `findings.json` shall be equal, with no converter, because the form of `findings.json` and of the file of decided findings stays. The only exceptions are the 2 known differences of the join in section 10 of the architecture.
- **REQ-11 — Each commit works:** WHILE the story is built, `abstraction-review` shall pass its tests after each commit.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-2` (Proof before payment), `INV-4` (Old path stays)
- Must not change: the messages and the report of the code review, and the wording of each agent.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-01, E01-REQ-02, REQ-01, REQ-02, REQ-06 | 1 call about 5 methods together, 1 question about 12 classes, 2 findings on 2 fields of 1 class | 1 target with 5 ids; 12 calls with 1 target each; 2 findings with the same target | Script tests, at no model cost |
| E01-REQ-10, REQ-03 to REQ-05, REQ-12 | 1 check result for each state and each reason | The state and the reason in the result; a reason that is missing or does not fit stops |
| REQ-13, REQ-14 | 1 case for each rule of the join, 2 findings with no keeper, a chain of 3 findings | The findings of the rule, in the list of their own | Script tests, at no model cost |
| REQ-15 to REQ-19 | 2 totals with the same sentence; an answers file for the second inner part; a failure and a question of 1 check on 1 text; a plan with a narrowed pair | 1 call with the first label; the answer is taken; both are found by their state; the line and its file in the reason | Script tests, at no model cost |
| REQ-08 | 1 stored document run, 1 stored code run | Converted there and back, each file is equal but for the place of a decision in the list | Script tests, at no model cost |
| REQ-07, REQ-09, REQ-10 | 12 document runs, 308 code runs | Equal hashes, calls and reports | Comparison command, at no model cost |
| REQ-11 | Each commit | The tests pass | Script tests, at no model cost |

Verify: Done when the engine command shows equal hashes, equal calls and equal reports, and a test shows 5 methods as 1 target and 12 classes as 12 calls.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-engine-is-ready/epic-engine-is-ready.md, section Requirements
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, sections 4 and 9, step 6
- source — docs/records/decisions.md, D524 (yy)

## Notes

- In the larger set of 3,689 stored document runs, 1 difference is known: 3 calls of 1 document, in 3 runs, change the order of 2 texts that stand on 1 line. The larger set is no part of the check. The bar for landing is 0 differences in the calls, hashes, reports and `findings.json` of the 12 document runs and the 308 code runs of story 1.5. The order of the list in `results.json` may differ in the runs that section 10 of the architecture names, and the list is equal as a set.
- A finding moves only to a record that is judged, as section 4 of the architecture says. This is a wanted change of behavior and a commit of its own.
- 2 further differences of the join from today are known, and the 320 stored runs show neither: a chain of findings that a fourth finding closes, and the order of a tie. The architecture names them in section 10.
- No finding is rejected before story 1.10, because the engine has no refuter and no verifier until then.
- Decision: 2026-12-27 — the story is in progress since that day, on the branch write/call-result-finding.
- Decision: 2026-12-28 — the story is landed as d3a66566, da9432e7 and 39e080aa on the branch write/call-result-finding and stays in review: REQ-06 is not shown.
- Decision: 2026-12-28 — the story is done: the targets of several ids of story 2 of this epic, landed as 1d56ad9e and 0d962115, show REQ-06.

### Evidence, checked 2026-12-28 on commit 39e080aa

`RS` is `plugins/laminar/skills/review/scripts/` and `AS` is `plugins/laminar/skills/abstraction-review/scripts/`. The tests under `.claude/skills/run-checklist/tests/abstraction-review/` and `compare-engines.test.mjs` ran here: 1,767 passed.

- Verify, 5 methods and 12 classes: `question-call` holds 1 target with 5 ids and 12 calls with 1 target each.
- Verify, equal hashes, calls and reports, E01-REQ-01, REQ-07, REQ-09, REQ-10: the 308 code runs are equal, and the 12 document runs are equal but for the known order in 5, as reported to this check, which ran no comparison. 3,500 random runs were equal before the wanted change of 39e080aa, as reported.
- E01-REQ-02, E01-REQ-10, REQ-01: `finding-join` keeps 2 findings with no keeper and no shared citation, and `check-result` holds each state and reason.
- REQ-02, REQ-15, REQ-16: `AS/ask/QuestionCall.mjs` holds `target` and `partNumber` and writes the text of a target, `question-call` asks 1 call under the first label for 1 message, `AS/results/CheckedFindings.mjs` asks the second look for each finding by its own call, and `reference.md` names `<id> inner part <n>`. Since 62e5d91a `ask/SlotCalls.mjs` and `results/second-look/SecondLook.mjs` do this in place of that file, and `second-look` asks 1 time for 2 findings with 1 equal message and gives each its own attempt, and since 5df60d9c it asserts an own verdict for each.
- REQ-17, REQ-18: `AS/results/CheckResults.mjs` numbers the findings of the check results before the joined ones, `AS/results/StandingFindings.mjs` sorts by record, check and number, and `AS/render/ReviewResult.mjs` writes no id of a finding.
- REQ-19: `AS/cli/RunPlan.mjs` writes each pair as `checkId` and `target` and each pair that is not asked with its reason, and `stored-results-conversion` converts a plan with a narrowed pair.
- REQ-03, REQ-04, REQ-12: `AS/check-result/` holds the 5 states, the closed list of causes with the line and file of a narrowing, and a state that is worked out, and `check-result` covers them.
- REQ-13, REQ-14: `AS/results/joins/` holds the 4 rules and `joinedFindings`, and `finding-join` and `judged-records` cover them.
- REQ-05: `AS` holds no state `absent`, and `grade-document.mjs` and `FlipMeasure.mjs` each hold their own `NOT_IN_THE_RUN`.
- REQ-08: `stored-results-conversion` and `stored-run-conversion` pass, and the converter gives the 320 stored runs back with no difference in 22,676 calls, as reported.
- REQ-11: the tests pass at the last commit. This check ran none at d3a66566 or da9432e7.
- The full checklist is clean with 7,439 tests, and the findings of the reviewer are fixed, as reported to this check. Section 10 of the architecture names the known differences.
- The comparison of the 476 prepared fixtures ran on 39e080aa: 476 the same, 0 differ, as reported.
- REQ-06, checked 2026-12-28 on the branch write/review-any-abstraction: `results/CheckResults.mjs` gives each finding the whole target of its pair and takes the place of the report from the check, and `listed-targets` reports on 1 record of a target of 2 ids. A probe run 1 time, at no model cost, returned 2 findings at 2 fields of 1 class for a target of 2 ids: each kept both ids, and they were not joined.
- The case of the verification table with 2 findings on 2 fields of 1 class, checked 2026-12-28: it landed as 5df60d9c in `second-look`, whose 96 tests passed here: a target of 2 ids gives 2 findings on 2 lines of 1 class, each keeps both ids, and both stand.
