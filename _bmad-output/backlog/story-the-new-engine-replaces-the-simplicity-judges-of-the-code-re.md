---
id: 209
type: story
title: "The new engine replaces the simplicity judges of the code review, 1 judge at a time"
after: []
refined: false
hitl: true
risk: high
---

# The new engine replaces the simplicity judges of the code review, 1 judge at a time

## Description

The initiative code-review-on-the-new-engine holds this work now, and no work starts from this ticket (D524 tt and yy). The text below is the older plan.

The small questions of `abstraction-review` take the place of simplicity judges of the code review, 1 judge at a time, after the release of the document review. Users get a cheaper review with steadier answers, and the maintainer keeps 1 set of questions. No go is given: D474 holds the goal, and D501 leaves the move to a later ruling. The present initiative stays about documents and does not touch the code review (INV-10).

**Scope, as proposed:** at most 7 of the 20 judges: class, class inner abstractions, method, module, module inner abstractions, variable and decision. The judges of comments, correctness, tests, performance and design relations stay.

**Measure for 1 judge, as proposed:**

- Cases: every eval case that names the judge, a line that cannot be read counting as missed, and new lines by an author who has not seen the questions.
- Against: the present judge, run again on the same cases, 3 runs of each side.
- Pass: no expected line lost that the present judge finds in 2 of 3 runs, no new forbidden finding in 2 of 3, 0 flips, a lower cost and no longer time.
- Last: the whole suite once, then 3 past changes of real code, read blind. The maintainer decides for each judge.

**Slices, an outline and no stories:**

| Slice | Checks | Today |
| --- | --- | --- |
| 1. Class inner abstractions | UP1 | 5 of 6 found, right details in 2 of 6 |
| 2. The 2 folder judges | UP1, PF2 | UP1 finds 0 of 7; PF2 not tried on code |
| 3. Variable, method and class | PF1, UP1 | PF1 finds 3 of 7 on methods |
| 4. Decision | IM1 | 0 of 79 lines can be asked |

The first slice has 4 steps: the way in gives all fields, public methods and inner types of a class; a shadow run compares UP1 with the present judge on the same run folder, for maintainers only; the proof is the measure above; the switch turns each UP1 result into a possible finding `S5`, and the old judge leaves in the same release. The goal stops where slice 1 fails after 2 rounds of wording.

## Requirements

Verify: Done when the maintainer has ruled the open questions and the goal is an initiative with its slices, or a decisions record entry says that the code review keeps its judges.

## References

- source — docs/records/decisions.md, D474, D501, D518 to D523
- local, not published — .workspace/reports/2026-12-25-one-engine-john.md
- local, not published — .workspace/reports/2026-12-25-one-engine-winston.md
- local, not published — .workspace/reports/2026-12-25-questions-on-code-cases.md
- related — backlog 211, the code lines of UP1 as a standing test
- related — _bmad-output/initiative-one-shot/tickets/epic-judge-split/epic-judge-split.md

## Notes

- 2026-12-25: filed as a later goal; no go and no date.
- Waits for: the release of the document review (story 10.12 of the initiative review any abstraction), and then a go for each slice.
- Open question: do the 7 simplicity judges move, or all 20?
- Open question: may a cheaper judge lose a few findings?
- Open question: do the refuter and the verifier stay behind the new questions on code?
- Open question: the condition of 0 flips is met by no check today, so does it stay the condition of a move?
- Risk: a finding lost in silence, and the design skill, whose shape check runs the same judges.
- Decision: 2026-12-27 — D524 (tt) and (yy) replace the plan of this ticket, which moves 1 judge or 1 group at a time and measures each. The move of all judges and then their split stand in _bmad-output/.archive/initiative-code-review-on-the-new-engine; the split is its epic split-judges-by-failure. The text above stays as it was written, and no work starts from this ticket.
- 2026-12-30 — Dropped, by D526 (a): epic-judges-become-small-questions holds the whole split of the judges, by D526.
