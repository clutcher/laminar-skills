---
type: epic
title: "The new engine is ready for the code review"
parent: initiative-code-review-on-the-new-engine
covers: [CAP-1]
okrs: []
invariants: [INV-1, INV-2, INV-3, INV-4, INV-5]
sources: [docs/records/decisions.md]
companions: []
after: []
refined: false
status: done
risk: high
---

# The new engine is ready for the code review

## Description

The new engine of the skill `abstraction-review` gets everything that the 20 judges of the code review need, before any of them moves (D524 (yy)). Only the folder of the records that both skills share moves into the skill `review`, and no message or report of the code review changes by it. 3 present judges serve as test inputs: the class judge, the over-extraction judge and the judge of I/O paths. They go live nowhere. The epic ends with the go of the user.

## Outcome

The maintainer can start the move knowing that the engine takes what the code review needs, so a gap is found before the move and not in the middle of it.

## Invariants

- **INV-1 — Equal proof:** IF a change of the move gives a message of the code review that differs from the stored one, or an output of the merge or a report that differs from the new baseline, THEN the builder shall not land the change. The new baseline is what the code before the first change writes on the stored returns, because the merge of today writes more files than the stored runs hold.
- **INV-2 — Proof before payment:** The builder shall prove a change on stored messages at no model cost before any paid run reads the change.
- **INV-3 — Paid runs within limits:** Every paid run of this initiative shall follow the spending limits of `.claude/rules/session-work.md`, section 3, with its estimate stated before it and its measured cost after it.
- **INV-4 — Old path stays:** The code review shall run on its present path until the switch lands.
- **INV-5 — No client words:** Every file of this initiative shall name a project only as "the project" or by its project alias, and shall hold no code of a project.

## Requirements

- **E01-REQ-01 — Forms kept:** The new engine shall keep fixed forms for the input and the answer, an id for each question and 1 script for each failure.
- **E01-REQ-02 — Subjects:** The new engine shall ask about 1 abstraction, about several abstractions that the script of the failure picks, or about a decision, and shall report each in 1 place.
- **E01-REQ-03 — Decision:** The new engine shall keep a decision as a record of its own, with its sentence and its places, also where no place is an abstraction; a business rule and a design decision both count (D524 (yy)).
- **E01-REQ-04 — Inputs of a question:** The new engine shall give a question what it needs as text or as a file, prepared by scripts and reused.
- **E01-REQ-05 — Once for a run:** The new engine shall prepare something 1 time for a whole run, also with a model.
- **E01-REQ-06 — Any agent:** The new engine shall run a small question, a reader, a searcher or a free agent as a step, each with its tools.
- **E01-REQ-07 — Old answers:** The new engine shall take the answer form of a present judge as it is.
- **E01-REQ-08 — Free tree:** The new engine shall join 2 branches again and shall hold no limit of 4 stages.
- **E01-REQ-09 — Batch:** The new engine shall ask about up to 12 abstractions in 1 message.
- **E01-REQ-10 — Ends:** The new engine shall end each judgment as failure, no failure, question to the author, or not checked with its reason.
- **E01-REQ-11 — After the answers:** The new engine shall hold the merge of findings, the answer finder, the refuter and the verifier, and shall show the verifier the refutations.
- **E01-REQ-12 — Good results:** The new engine shall return a good result, such as a path that a test covers, beside the findings.
- **E01-REQ-13 — Changed file:** IF a file that a reader was given has changed, THEN the new engine shall not reuse the answer of that reader.
- **E01-REQ-14 — Form is a fact:** A script of the new engine shall be able to read whether an abstraction is code, such as from the place of its name, and the new engine shall never use it as a first level that sorts the abstractions (D524 (yy)).

## Story Coverage Matrix

| Story | Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1.1** | The data structures of the engine are designed | E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-10, E01-REQ-14 | INV-5 | none |
| **1.5** | 4 commands compare the stored runs | none of its own | INV-1, INV-2, INV-5 | none |
| **1.6** | The abstraction, its parts and its change | E01-REQ-01, E01-REQ-14 | INV-1, INV-2, INV-4 | none |
| **1.7** | Enrichments with declared words | E01-REQ-04 | INV-1, INV-2, INV-4 | none |
| **1.8** | The decision | E01-REQ-03 | INV-1, INV-2, INV-4 | none |
| **1.9** | The call, the result and the finding | E01-REQ-01, E01-REQ-02, E01-REQ-10 | INV-1, INV-2, INV-4 | none |
| **1.2** | The 3 test judges and the screen | E01-REQ-04, E01-REQ-05, E01-REQ-06, E01-REQ-07, E01-REQ-09, E01-REQ-13 | INV-1, INV-2, INV-4 | none |
| **1.10** | The second look and the covered paths | E01-REQ-11, E01-REQ-12 | INV-1, INV-2, INV-4 | none |
| **1.11** | The free tree | E01-REQ-08 | INV-1, INV-2, INV-4 | none |
| **1.12** | The name of a skill out of its own file | E01-REQ-02 | INV-1, INV-2, INV-4 | none |
| **1.3** | The engine code passes the review (dropped 2026-12-28, replaced by 2.10 and 2.11) | none of its own | INV-1, INV-3 | none |
| **1.4** | The small evals run and the user gives the go | E01-REQ-02, E01-REQ-07, E01-REQ-10 | INV-3, INV-5 | none |

## Done when

- Each finding of the skill design on the data structures is taken or rejected with a reason.
- The 4 comparisons of story 1.5 are equal on the extended engine at no model cost, and so are the stored messages of the 3 test judges and of the second look.
- The small evals ran with every call answered or named as not checked, and the user gave the go.
- Each finding of the review of the engine code is fixed or has a written reason, by stories 2.10 and 2.11 of epic code-review-moves.

## Boundaries

- Non-goal: a present judge goes live on the new engine; that is epic code-review-moves.
- Non-goal: a new question or a changed wording of an agent.
- Non-goal: a web search or a command run by a free agent.
- Touch point: the review of documents and texts by `abstraction-review`, which keeps working after each commit.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/initiative-code-review-on-the-new-engine.md
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md
- source — docs/records/decisions.md, D524 (yy)

## Notes

- Assumption: a free agent reads and searches only in what it was given, and the user is asked before the first one that does more.
- Assumption: several abstractions that the script of a failure picks together are 1 target, so the same fault in all of them gives 1 finding.
- Decision: 2026-12-27 — the extension of the engine is split into 8 stories, because 1 story held the forms, the test judges, the second look and the tree. The build order is 1.1, 1.5, 1.6, 1.7, 1.8, 1.9, 1.2, 1.10, 1.11, 1.12, 1.3, 1.4. Stories 1.6 to 1.12 change the same scripts, so each waits for the one before it. Story 1.12 stands beside the 8, because the name of a skill is a main use of the engine, and a `SKILL.md` that a person gives must work before the small evals.
- Assumption: a rule with nobody named as responsible gives a question to the author and no finding (D524 (x)).
- Open question: no present judge has run on the new engine yet, and a form that none of the 3 test judges holds shows up only in the move.
- Decision: 2026-12-28 — story 1.3 is dropped: the move continues without the review of laminar of the engine code (D524 (yy)). The build order ends with 1.12 and then 1.4, and the epic asks for no finding of that review. REQ-03 of story 2.2 reads the moved code after the engine stage.
- Decision: 2026-12-30 — closed on the word of the maintainer: every ticket is done or dropped, and both reviews run on this engine in 0.80.3. The fixes of the findings on its code are story 2.10 of epic code-review-moves alone, so that line of *Done when* moves there.

### Closure check, 2026-12-28

Done when, met so far:

- The findings of the skill `design` on the data structures: 1 pass ran and each finding is taken or rejected with a reason (story 1.1).
- Equal comparisons, run on a25b866e, whose `plugins/` and `.claude/` trees equal those of the branch: judge messages 325, 11, 7 and 74 of 74 equal; second-look messages 533 and 71 equal, and 970 files with stand-in answers equal; second-look results 326 of 326 stored and 4,000 of 4,000 made-up cases equal, with the 2 known classes; 308 of 308 code runs equal to the baseline of 2026-12-28. The 476 prepared fixtures were 476 same at the comparisons of the second look, and since 62e5d91a the only script change under `plugins/laminar/skills/review/scripts` is that `results/Verdict.mjs` no longer exports 1 function, which is no script of the prepare step. These are 1 run, reported to this check, which ran no comparison.
- The small evals ran with every call answered or named as not checked (story 1.4). The user gave the go for the migration before these runs and saw their results after them.

Requirements: E01-REQ-01 to E01-REQ-14 each stand in a done story of the Story Coverage Matrix, by the evidence of that story. The dropped story 1.3 covered none of them.

Not met: the review of the engine code. The epic stays in progress and waits for stories 2.10 and 2.11 of epic code-review-moves (D524 (yy)). Epic code-review-moves does not wait for this close, because what it needs from this epic is the go of the user, which is given.
