---
type: epic
title: "After the last judge has moved, the eval suite gives the same answer in each run, with no failing case"
parent: initiative-one-shot
invariants: [INV-1, INV-2]
sources: [docs/records/decisions.md]
after: []
refined: false
risk: high
---

# After the last judge has moved, the eval suite gives the same answer in each run, with no failing case

## Description

The suite is the measure of every other step, so a suite that changes its answer hides whether a step helped. Of the 476 cases of the code review, 419 passed in 3 suites, 26 failed in all 3 and 31 changed (D526). All 57 were read by the book, and 26 cases are corrected. The cases of a judge are made right in its step of the split, because the split replaces the judges and their questions (D526 c). This epic keeps what does not depend on a judge of today: the checks of a run, and the measures of the whole suites after the last judge.

## Outcome

After the split of the judges, a person who changes the plugin runs the suite and trusts each line that changes, because on an unchanged version none does.

## Invariants

- **INV-1 — The book before the question:** WHEN a case fails or changes its answer in a suite after the last judge, the builder shall check the case by the book before any question or judge changes (D526 c).
- **INV-2 — Go before a paid run:** IF a paid run has no go by the spending rules of `.claude/rules/session-work.md`, section 3, THEN the run shall not start.

## Done when

- 3 suites of the code review on 1 version show no case that fails and no case that changes, or show at most the limit that the maintainer accepted, with the measured counts.
- The review ran several times on 1 real input with unchanged code, and the share of findings that come back is proven or its limit is accepted.
- A run of the suite shows its bad runs, and no forbidden line can never fail.
- The design suite and the check-conventions suite ran whole once, and each of their failing lines has its reading.

## Boundaries

- Non-goal: a split of a judge, the cases of a judge and the 4 questions that the book leaves open; owner: epic-judges-become-small-questions.
- Non-goal: a rewrite of the Java cases to other conventions, which is backlog 171.
- Touch point: the eval documents, their lines and their reviewed abstractions files; owner: epic-most-findings-of-a-document-are-right.

## References

- parent — _bmad-output/initiative-one-shot/initiative-one-shot.md
- source — docs/records/decisions.md, D526
- source — local, not published — .workspace/reports/2026-12-30-always-failing-cases-by-the-book.md
- source — local, not published — .workspace/reports/2026-12-30-changing-cases-by-the-book.md

## Notes

- Decision: 2026-12-30 — D526 (c): the suite is not made stable before the split of the judges, because a repair of a judge that the split replaces is thrown away. Story 18 can start at any time. The stories 5, 21 and 8 wait for the last switches of epic 8, which are the stories 8.10 and 8.12. Only the measures wait, so this epic holds no gate on the whole epic.
- 2026-12-30 — Dropped: story 13, moved to 8.11, by D526 (c).
- 2026-12-30 — Dropped: story 14, moved to 8.7, 8.11 and 8.12, by D526 (c).
- 2026-12-30 — Dropped: story 16, moved to 8.7, 8.10 and 8.12, by D526 (c).
- 2026-12-30 — Dropped: story 17, moved to 8.10, 8.11 and 8.12, by D526 (c).
- 2026-12-30 — Dropped: story 19, moved to 8.7, 8.8, 8.11 and 8.12, by D526 (c).
- 2026-12-30 — Dropped: story 20, moved to 8.5 and 8.11, by D526 (c).
- Verdicts on the 26 cases that always fail, 28 lines, 1 reader: 12 lines where the case is wrong, 2 borderline, 12 where the review is wrong, of them 4 lost by a script, and 2 for the maintainer.
- Verdicts on the 31 cases that change, 39 lines, 1 reader: 13 fixed already by the rule on proved questions, 12 where the judge is unstable, 8 borderline, 3 where the case is wrong, and 3 for the maintainer, which are 2 questions.
- The step that flipped in the 31 cases: the judge in 19, a script after the answer finder in 7, the verifier in 3, the screen in 1, and a script that reads the marks of the judge in 1. The refuter changed no result.
- Assumption: the verdicts of 1 reader hold until a second reader or a run shows otherwise.
