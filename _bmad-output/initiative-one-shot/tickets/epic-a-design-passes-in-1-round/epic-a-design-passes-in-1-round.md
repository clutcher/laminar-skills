---
type: epic
title: "A design passes the review in 1 round"
parent: initiative-one-shot
invariants: [INV-1, INV-2]
sources: [docs/records/decisions.md]
after: []
refined: false
risk: high
---

# A design passes the review in 1 round

## Description

The skill `design` and the design guide help a person or an agent to write a design. The review of the code that follows still keeps findings, so the work goes round again. This epic measures the goal on fictional briefs and on 2 real cases, and closes the known gaps of the design, the writers and the guide.

## Outcome

A person who designs a change with the plugin gets code on which the next review keeps no finding.

## Invariants

- **INV-1 — A wrong finding is no fault of the design:** IF a finding of the first review is wrong or lies outside the change, THEN the grade shall not count it against the design.
- **INV-2 — Go before a paid run:** IF a paid run has no go by the spending rules of `.claude/rules/session-work.md`, section 3, THEN the run shall not start.

## Done when

- The goal is measured on fictional briefs: 0 findings after round 1, or after at most 1 fix with the guide.
- The fix cycle of the db-scheduler case meets its bar: at most 7 valid open items, at most 2 that no check saw, and at most 5 that a check saw and left open. The fix cycle of the jobrunr case is graded item by item.
- Each kept finding of both cycles is fixed, wrong, outside the change or stands as a ticket.
- The guide and the review give the same answer on each ruled point.

## Boundaries

- Non-goal: the loop of a project around the plugin, which belongs to that project.
- Non-goal: a version number. The skill `prepare-release` moves the version when a release is made.
- Touch point: the same findings on unchanged code; owner: epic-stable-eval-suite, story 21.

## References

- parent — _bmad-output/initiative-one-shot/initiative-one-shot.md
- source — docs/records/decisions.md, D526, D501, D510, D525
- related — _bmad-output/initiative-one-shot/tickets/epic-release-0-81/epic-release-0-81.md
- related — _bmad-output/initiative-one-shot/tickets/epic-reference-case/epic-reference-case.md
- related — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-design-guide/epic-design-guide.md

## Notes

- Decision: 2026-12-30 — D526: this epic takes in what is still wanted of release-0-81, reference-case, design-guide and the goal of the architect. The words *on 0.80.0* and *on 0.81* of the older tickets fall away: each run uses the current version.
- The last graded cycle of the db-scheduler case missed the bar by 1: 8 valid open items against 7.
- Open question: the number of plans in a row before the design stops and asks a person. The working value is 3.
