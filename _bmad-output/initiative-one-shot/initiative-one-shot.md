---
type: initiative
title: "The judges are small questions, the evals are stable, and a design passes the review in 1 round"
sources: [docs/records/decisions.md]
status: in-progress
---

# The judges are small questions, the evals are stable, and a design passes the review in 1 round

## Description

This initiative holds the whole plan of the plugin (D526). It has 3 main goals. The eval suite gives the same answer in each run, with no failing case. The judges of the code review become small questions that hold for any abstraction. A design passes the review in 1 round. 1 more goal stands beside them: most findings on a document are right.

What stands today: release 0.80.3 is out, and the review of code and the review of documents run on 1 engine. The code review still asks its 20 judges. The suite of the code review has 476 cases. In 3 suites 419 cases passed each time, 26 failed each time and 31 changed their answer. On 2 test designs, 20 of 26 findings of the document review are still wrong after the fixes of 2026-12-30.

## Outcome

A person who runs the review gets the same right findings each time, on code and on documents, and a design that follows the guide passes that review in 1 round.

## The order

1. The stable eval suite comes first, because every other step is measured with it (D526 c).
2. The judges move 1 at a time, each after its own cases are checked. The first judge has only stable cases, so its step and the trial beside it do not wait for the whole suite.
3. The design goal is measured early on fictional briefs. Its fix cycle on real cases waits until the review gives the same findings on unchanged code.
4. The findings on documents are a track of their own and wait for no other epic.

## Done when

- 3 suites on 1 version show no case that fails and no case that changes, or show at most the limit that the maintainer accepted.
- Each judge of the code review is replaced by small questions that are at least as good on its cases, or stays by a ruling with its reason.
- End goal: the fix cycle of each real case gives 0 kept findings in the next review after 1 redesign, and a design on a fictional brief passes the review in 1 round.
- First stage of the end goal: 0 to 10 method or variable findings after the first redesign, a second design round, then a stable 0, which is 0 in 2 review runs or in 4 of 5.
- More than half of the findings on documents that shaped no fix are right, in each of 3 runs of 1 version.

## Boundaries

- Non-goal: the findings on the product code of the plugin as a program of its own. A module is cleaned when its judge moves (D526 e).
- Non-goal: the system-scale rules of correctness and performance, which are backlog 262.
- Non-goal: the conventions of a project, which belong to that project.
- Touch point: the skill `design`, whose shape check asks the same judges as the code review; owner: epic-judges-become-small-questions for the judges, epic-a-design-passes-in-1-round for the design.

## References

- source — docs/records/decisions.md, D526, D524, D335
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md
- source — local, not published — .workspace/reports/2026-12-30-plan-of-the-judge-split.md
- source — local, not published — .workspace/reports/2026-12-30-new-home-of-each-open-ticket.md

## Notes

- Decision: 2026-12-30 — D526: 4 epics hold the plan. The initiatives review-any-abstraction and code-review-on-the-new-engine and the epic belonging-with-siblings close, and what is still wanted of them stands in these 4 epics or in the backlog. The older decisions of this file on releases 0.80.0 and 0.81 are history and stand in git.
- Decision: 2026-12-30 — the 4 epics are epic 3 (stable eval suite), epic 8 (the judges become small questions), epic 9 (a design passes in 1 round) and epic 7 (findings on documents). The epics 1, 2, 4, 5 and 6 are closed.
- Decision: 2026-12-12, still in force — the final code of a real case is the input of the fix cycle and never an oracle of 0 findings. A wrong finding, or one outside the change, in the first review never counts against the design.
- Decision: 2026-12-12, still in force — the end goal is 0 kept findings after 1 redesign, and the staged bar of 2026-11-18 is its first stage.
- Decision: 2026-12-12, still in force — a count never decides a design question at any scale. An unnamed part failure or a mixed level of abstraction decides.
- Decision: 2026-12-07, still in force — no ticket is dropped by a triage hint.
