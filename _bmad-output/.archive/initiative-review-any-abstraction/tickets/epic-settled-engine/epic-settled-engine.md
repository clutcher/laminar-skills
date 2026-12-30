---
type: epic
title: "Phase 1: the settled engine is written"
parent: initiative-review-any-abstraction
covers: [CAP-1, CAP-3, CAP-4, CAP-5, CAP-6, CAP-8]
okrs: []
invariants: [INV-1, INV-2, INV-5, INV-6, INV-7, INV-8, INV-10, INV-12]
sources: [docs/records/decisions.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md]
companions: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: []
refined: true
status: done
risk: high
---

# Phase 1: the settled engine is written

## Description

Every change of the engine that D524 settles is written in this epic: the engine, the questions, the scripts, the report, the 4 added checks of D524 (o), the eval cases and the script tests. No eval and no paid run happens here. Each story is 1 step for 1 fresh builder. The script tests are written last, and they run 1 time, at the end, with the checklist. Then the maintainer reviews, and epic test-evaluate-fix, which is phase 2, measures.

## Outcome

The maintainer reviews 1 tree that holds the settled engine, with clean script tests and a clean checklist.

## Requirements

A requirement with an id of E09 moved here from epic test-evaluate-fix and keeps its id.

- **E15-REQ-01 — No question on the name:** The engine shall ask no question that filters a result before the report, so the question `who-settles-the-name`, the state `kept out` and the mark `settledHere` shall leave together (D524 m).
- **E09-REQ-89 — Asked once by default:** The engine shall ask a question 1 time by default, and every question of this review shall be asked 1 time (D524 k).
- **E15-REQ-04 — Several times:** WHERE the script of a failure asks a question several times, the script shall take 1 end result from the answers (D524 k).
- **E09-REQ-65 — 1 script for each failure:** Each of the failures Prediction Failure, Unnamed Part Failure and Incomplete Mental Model shall have 1 script, `PF.mjs`, `UP.mjs` and `IM.mjs`, that holds its checks with their questions, their order, their conditions and the functions that decide, and the scripts and the agent files shall stand in folders of the group and of the failure (D524 b, d).
- **E09-REQ-66 — Checks decide apart:** IF a question of 1 check of a script has no answer, THEN every other check of that script shall keep its result (D524 b).
- **E15-REQ-02 — A check is named:** A narrowing line of a project, a finding, `--checks` and the label of a call shall name a check by the marker of the failure and the name of the check, as `PF/misleadingName` (D524 n).
- **E09-REQ-69 — 6 slots:** The engine shall have 6 slots for further model calls, which are prepare, refute, verify and own section of the report in the script of the run, and search and decide in the script of a failure, and all 6 shall be empty, as keys with the value null and an interface in the engine, until the first is filled (D524 g).
- **E09-REQ-83 — Empty slots make no call:** WHILE a slot is empty, a run shall make no further call, and no story of this initiative shall fill one (D524 g).
- **E09-REQ-84 — The code review against the slots:** The table of the architecture that gives each agent of the present code review its place in the engine shall fit the 6 slots, and each place that is missing shall be named there.
- **E15-REQ-03 — PF5 before PF6:** The second check of Prediction Failure shall ask PF5 first and PF6 only for the inner abstractions whose numbers PF5 gives, and `decide` shall pair each answer by that number (D524 n).
- **E09-REQ-77 — The flow of UP:** The script of the unnamed part failure shall ask UP1 first, stop with a finding where the rules of the script leave a group, and else ask UP2 to UP5 at the same time; the question whether each entry belongs at all shall leave (D524 n).
- **E15-REQ-05 — 2 lists of a class:** The script of the unnamed part failure shall give a class as 2 lists, its public methods and its public fields, and each list shall go through the flow alone (D521 z).
- **E15-REQ-06 — Neutral message:** The messages of UP shall put the same words around the list for every source and shall hold no instruction.
- **E15-REQ-07 — 1 shared entry:** IF 2 groups of UP share only 1 entry, THEN the script shall keep them as 2 parts (D524 n).
- **E15-REQ-08 — The join counted:** WHEN the join rule is written, a count on the stored answers at no model cost shall show which findings it changes.
- **E09-REQ-85 — Every question is generic:** Every question of the first version shall run on every abstraction that holds enough for it, and `plan` shall print more than 0 calls for 1 generic list and for 1 document, at no model cost (D524 c).
- **E15-REQ-09 — Ids of PF:** The questions of Prediction Failure shall carry the ids PF1 to PF6, and PF5 and PF6 shall be the second check.
- **E15-REQ-10 — Ids of IM:** The questions of Incomplete Mental Model shall carry the ids IM1 to IM9.
- **E15-REQ-11 — Ids of the text questions:** Each question that reads a text into abstractions shall carry an id with the marker EA, EA1 to EA8 (D524 n).
- **E09-REQ-70 — 1 id for 1 question:** Each question shall have 1 id, a 2-letter marker and a number, the name of its agent file shall start with that id, and the rules check shall report a question with no id, an id on 2 questions and a file outside its folder (D524 a, d, n).
- **E15-REQ-12 — Names everywhere:** The plugin manifest, the skill files and the vocabulary shall name each agent, check and question as the engine does.
- **E15-REQ-13 — Guide:** The skill `abstraction-guide` shall hold the check ids, the check questions and the guide sentences of the settled engine, and no line of a question agent.
- **E09-REQ-67 — Same results after a move:** WHEN a script or an agent file only moves or takes a new name, its questions shall give the same messages and the same results on the stored abstractions files and answers as before; a check whose questions or order D524 (n) changes is not held to this.
- **E15-REQ-14 — Failure told as success:** The review shall give a finding where an abstraction tells a failure as success (D524 o).
- **E15-REQ-15 — Business rule in a screen or a pass-through part:** The review shall give a finding where a screen, or a part that only passes data on, decides a business rule (D524 o).
- **E15-REQ-16 — 1 request for each item:** The review shall give a finding where an abstraction makes 1 request for each item and 1 request takes all (D524 o).
- **E15-REQ-17 — A value of another part:** The script of the unnamed part failure shall judge the values of a closed set as a list and report a value that belongs to another part (D524 o).
- **E09-REQ-72 — Failure and check, never a question:** Each expected and forbidden line, each grader and a decided finding shall name the failure, a narrowing line of a project shall name the check as `PF/misleadingName`, and none shall name the id of a question (D524 a, n).
- **E09-REQ-49 — Transcripts checked by script:** A script at no model cost shall read the transcript of every agent of a paid run and fail where it was not headless, its session context is not empty, it holds more than 1 user entry or another message than its call, it holds an attachment of an unknown type or lacks an entry the script needs, or its system prompt does not start with the agent body; 1 failed agent voids the run, and the grade prints that in place of a score.
- **E15-REQ-18 — 2 engines side by side:** A script shall write the results of the new engine as a `review.md` that the grader of the code review reads, and 1 command shall print findings, cost and time of both engines on the failures that both check and name each failure that the new engine does not check (D524 i).
- **E09-REQ-86 — The input from code:** WHEN a user starts `abstraction-review` on a branch, a pull request, a commit or files, the review shall go from that input to its report by the steps of its skill file alone, with no change of a file of the code review (D524 h, INV-10).
- **E15-REQ-19 — Tests written last:** WHEN every other story of this epic is written, the script tests of its requirements shall be written, and none shall run before all are written.
- **E09-REQ-02 — Unlisted word:** IF a shipped file of the generic review uses a word with no vocabulary row, THEN the rules check of the vocabulary shall report it.
- **E09-REQ-03 — Fake runs:** WHEN the fake run of the stage workflow runs the text stages of the extraction, the stages of every check and the other setups, each shall pass.
- **E09-REQ-04 — Wrong form:** IF an answer holds a key outside its form or breaks `of` or `eachOnce`, THEN `next` shall refuse it, offer the call 1 more time and never ask again because of what it says.
- **E09-REQ-05 — Integrity pass:** WHEN the integrity pass of the skill run-eval runs on the eval cases of the review, it shall fail an expected line that no check can raise.
- **E09-REQ-06 — Free checks of the skills:** WHEN the checks of the checklist read the files of the skills, they shall report no host construct, frontmatter, skill-name, client-word or guide-record failure.
- **E09-REQ-07 — Fix the cause:** IF a check or a test fails, THEN the builder shall fix the cause in its source file and run it again.
- **E09-REQ-34 — Unit tests:** WHEN the unit tests run on the branch, each shall pass, and each failure shall be fixed at its source.
- **E09-REQ-35 — Tests at no model cost:** WHEN the tests of the fields, the calls, the cost plan and the loader run, they shall list the abstractions that each check reaches on each eval document and abstractions file and show that the copied price rows equal the table of the code review, and a reviewer shall read the reach lists before any paid run.
- **E09-REQ-46 — Same output of the renamed scripts:** WHEN the extract and prepare commands run on every eval fixture of the review with the scripts of commit 4a2bff37, the release 0.80.2 on `main` before this branch, and with the scripts of the branch, by `.claude/skills/run-eval/scripts/eval-frozen-compare.mjs`, the output shall be byte-identical apart from the renames of epic book-wording, and the builder shall read every difference by hand (`.claude/rules/review-scripts.md`, section 11).
- **E15-REQ-20 — Held-out counts:** WHEN a document review is graded, the grader shall print the held-out lines as counts only, unless a person asks for them.
- **E15-REQ-22 — Start of a paid run ruled:** The eval README and the skill run-eval shall rule that each paid eval run starts as E09-REQ-48 says, with no conversation behind it (D518 d).
- **E15-REQ-23 — Checklist clean:** WHEN the checklist runs on the final tree of phase 1, it shall report no failure, and the builder shall read its whole output.
- **E15-REQ-24 — Fields of the added checks:** The extraction shall deliver `textsInside`, `users`, `calls`, `decision` and `decider`, each line with its own abstraction and place, and a step shall be able to ask only about the numbers that an earlier step chose.
- **E15-REQ-25 — Text around a call:** WHEN a diagram holds `loop`, `par`, `alt` or `opt`, the message shall carry the texts around each call, and an answer arrow shall become a text and no relation.
- **E15-REQ-26 — REST contracts:** A script shall read a method with its path, a JSON body and an OpenAPI description as an endpoint with its parameters, request, responses and fields, shall list what it cannot read, and shall open no link (D524 p).
- **E15-REQ-27 — Join across checks:** WHEN 2 checks see the same at the same cited place, the report shall show the entries of the table of section 15 of the flows.
- **E15-REQ-28 — Cases of the added checks:** The eval cases that section 15 of the flows names to carry over or as missing shall stand, written fresh in an invented domain, and the publish check shall pass on them.
- **E15-REQ-29 — Join only the same thing:** Two findings shall join only where they are about the same thing, so 2 rules on 1 line give 2 findings (D524 s).
- **E15-REQ-30 — Left-out places:** IF an answer leaves out a place, THEN the answer shall be invalid, and a pair with a missing answer of either side shall be not judged (D524 s).
- **E15-REQ-31 — Lines not graded:** The grader shall count a forbidden line that no answer judged as not graded, never as passed (D524 s).

## Story Coverage Matrix

| Story | Requirements covered |
| --- | --- |
| 15.1 | E15-REQ-01, E09-REQ-89 |
| 15.2 | E09-REQ-65, E09-REQ-66, E15-REQ-02, E09-REQ-69, E09-REQ-83, E09-REQ-84 |
| 15.3 | E15-REQ-03, E15-REQ-04 |
| 15.4 | E09-REQ-77, E09-REQ-85, E15-REQ-05, E15-REQ-06, E15-REQ-07 |
| 15.5 | E15-REQ-08 |
| 15.6 | E09-REQ-67, E15-REQ-09, E15-REQ-30 |
| 15.7 | E09-REQ-67, E15-REQ-10, E15-REQ-30 |
| 15.8 | E15-REQ-11 |
| 15.9 | E09-REQ-70, E15-REQ-12 |
| 15.10 | E15-REQ-13 |
| 15.11 | E15-REQ-14 |
| 15.12 | E15-REQ-15 |
| 15.13 | E15-REQ-16 |
| 15.14 | E15-REQ-17 |
| 15.15 | E09-REQ-67, E09-REQ-72, E15-REQ-31 |
| 15.16 | E15-REQ-20 |
| 15.19 | E09-REQ-49, E15-REQ-22 |
| 15.20 | E15-REQ-18 |
| 15.21 | E09-REQ-86 |
| 15.23 | E15-REQ-19 |
| 15.24 | E15-REQ-23, E09-REQ-02 to 07, E09-REQ-34, E09-REQ-35, E09-REQ-46 |
| 15.25 | E15-REQ-24 |
| 15.26 | E15-REQ-25 |
| 15.27 | E15-REQ-26 |
| 15.28 | E15-REQ-27, E15-REQ-29 |
| 15.29 | E15-REQ-28 |
| 15.30 | E15-REQ-19 |
| 15.31 | E15-REQ-19 |
| 15.32 | E15-REQ-19 |

## Done when

- The script tests and the checklist run 1 time on the final tree and report nothing, with every failure fixed at its source.
- The review of the tree by the maintainer happens at the pull request (story 10.12) and blocks no story of phase 2.
- No paid run and no eval run took place.

## Boundaries

- Non-goal: an eval, a paid run and a wording-test A/B, which are phase 2.
- Non-goal: a question of 1 scale and its key, which the first version does not hold (backlog 228).
- Non-goal: a filled slot (D524 g), a suggestion on a fix (D524 j), opening a link to another document.
- Non-goal: any change of a file of the code review (INV-10).
- Touch point: the architect, whose sections 11 to 16 of the flows give the chains of the added checks, the fields, the join, the cases and the REST model; their questions are a proposal until phase 2 measures them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, sections 1 to 16
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, sections 2 to 7
- source — docs/records/decisions.md, D521, D523, D524

## Notes

- Decision: 2026-12-25 — the maintainer rules 2 new phases. This epic is phase 1, writing only, and epic test-evaluate-fix is phase 2, which holds every eval and every paid run. Building starts now with the settled parts.
- Decision: 2026-12-25 — phase 1 writes the script tests last and runs them 1 time with the checklist at its end, so no story before the test stories 15.23 and 15.30 to 15.32 writes or runs a test. A builder may still run a command by hand at no model cost to read its own work.
- Assumption: a test of the old form that no longer fits stays broken until story 15.23, so the tree is not clean between the stories and no commit needs a clean checklist before 15.24.
- Files of 1 builder at a time: `plugin.json`, the vocabulary, the decisions record and each `tickets.toml`.
- Lanes: the engine lane is 15.1, 15.2, 15.3 and 15.25, which follow each other. Beside it run the readers (15.26, 15.14, then 15.27), the eval cases (15.29, 15.17, 15.18), 15.8 and 15.19. After the core run UP (15.4), PF and IM (15.6, 15.7), FF, LD and LI (15.11 to 15.13), the input from code (15.21) and the join (15.28). Then 15.9, 15.10, 15.15, 15.20 and 15.22, and last the test stories 15.23 and 15.30 to 15.32, side by side, and 15.24.
- Decision: 2026-12-25 — the architecture holds the design of the added checks (flows, sections 11 to 16), so stories 15.11 to 15.14 wait no longer, D524 (p) puts the readers of REST contracts into phase 1, and stories 15.25 to 15.29 are added.
- Decision: 2026-12-25 — the building of the whole phase has started. Story 15.1 is written and not tested.
- Decision: 2026-12-26 — stories 15.17, 15.18 and 15.22 moved to phase 2: the first 2 need verdicts of the maintainer, and D524 (r) moves the split of the questions there. The open points of 15.19 and 15.20 moved to the first real run, story 10.31. Phase 1 ends with 15.24.
- 2026-12-30 — closed by D526 (b): released with 0.80.3, which is its proof. The 1 eval line that is still owed moved to story 7.9.
