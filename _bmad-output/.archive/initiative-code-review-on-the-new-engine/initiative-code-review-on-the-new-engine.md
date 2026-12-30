---
type: initiative
title: "The code review runs on the new engine"
sources: [docs/records/decisions.md]
companions: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
okrs: []
after: []
risk: high
status: done
---

# The code review runs on the new engine

## Description

The code review, the skill `review` with its 20 judges, moves onto the new engine, the one of the skill `abstraction-review` (D524 (tt) to (yy)). First the engine is finished before the code review uses it, reviewed and tested on small evals. Only the folder of the records that both skills share moves into the skill `review`, and no message or report of the code review changes by it. Then the code review moves onto it in 2 stages. Then the judges are split by failure.

## Outcome

A person who runs the code review gets the same report from 1 engine for both reviews, and later each failure judges any abstraction.

## Capabilities

| ID | Capability / Workstream | Owning Children | OKRs Moved |
| --- | --- | --- | --- |
| CAP-1 | The new engine can take everything that the code review needs | epic-engine-is-ready | none |
| CAP-2 | The code review runs on the new engine with equal messages and an equal report | epic-code-review-moves | none |
| CAP-3 | The judges are split, so that 1 script of each failure judges its abstractions | epic-split-judges-by-failure | none |

## Invariants

- **INV-1 — Equal proof:** IF a change of the move gives a message of the code review that differs from the stored one, or an output of the merge or a report that differs from the new baseline, THEN the builder shall not land the change. The new baseline is what the code before the first change writes on the stored returns, because the merge of today writes more files than the stored runs hold.
- **INV-2 — Proof before payment:** The builder shall prove a change on stored messages at no model cost before any paid run reads the change.
- **INV-3 — Paid runs within limits:** Every paid run of this initiative shall follow the spending limits of `.claude/rules/session-work.md`, section 3, with its estimate stated before it and its measured cost after it.
- **INV-4 — Old path stays:** The code review shall run on its present path until the switch lands.
- **INV-5 — No client words:** Every file of this initiative shall name a project only as "the project" or by its project alias, and shall hold no code of a project.

## Done when

- The user gave the go that the engine is ready, on the proof at no model cost, the review of the engine code and the small evals.
- The code review runs on the new engine after 1 switch, and at each of the 2 stages the messages were equal to the stored ones and the reports to the new baseline.
- The full code eval suite ran once on the new engine, and no case fails more often there than on the present engine.
- The judges are split by failure, and the cases of each split judge show no loss.

## Boundaries

- Non-goal: a new question, a new rule of a judge or a changed wording before the switch (INV-1).
- Non-goal: the ability to repeat a question for a vote.
- Non-goal before the switch: a new question about the change, a tree that goes on with another abstraction in the middle, a path that says where it was cut, the values of a request followed from the entry down, a first free agent with its right to use the web, the end of the line on the direction of a fix in the code review, and the end of the group design.
- Touch point: the review of documents and texts by `abstraction-review`; it keeps working after each commit; owner: the initiative review any abstraction.
- Touch point: the skill `design`, whose shape check runs the judges of the code review; owner: the skill `design`.

## References

- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md
- source — docs/records/decisions.md, D474, D501, D524
- related — _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md
- related — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine
- related — _bmad-output/initiative-one-shot/tickets/epic-judge-split/epic-judge-split.md
- related — _bmad-output/backlog/story-the-new-engine-replaces-the-simplicity-judges-of-the-code-re.md

## Notes

- Decision: 2026-12-27 — D524 (yy): the engine is finished in its own folder first; the class judge, the over-extraction judge and the judge of I/O paths serve as test inputs and go live nowhere before the move; the move has 2 stages; about 10 code cases run before the move; the skill design checks the data structures and the skill review checks the engine code in 1 or 2 passes.
- Decision: 2026-12-27 — the split is 3 epics in this order: the engine is ready, the code review moves, the judges are split. The third epic gets no stories until the switch.
- Decision: 2026-12-27 — the record of a change is no non-goal any more, because D524 (yy) moves the data of the code review first, and that data holds the change. A new question about the change stays a non-goal.
- Decision: 2026-12-27 — "in its own folder" of D524 (yy) means that the code review does not use the engine before the move. The folder of the shared records moves, because both skills import it.
- Source conflict: the architecture of the initiative review any abstraction, section The step engine, says in the paragraph "The way that loses least" that the old agents do not become steps in the scripts of the failures, and D524 (yy) orders the move in other stages than that text.
- Open question: the epic judge-split of the initiative one-shot, with D335, splits the same judges into questions on Sonnet, and only 1 of the 2 plans can stay. The maintainer rules which one.
- 2026-12-30 — closed by D526 (b): both reviews run on 1 engine since 0.80.3. CAP-3, the split of the judges, moved to epic-judges-become-small-questions of the initiative one-shot, which answers the open question which of the 2 plans of the split stays.
