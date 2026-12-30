---
type: epic
title: "Most findings of the review of a document are right"
parent: initiative-review-any-abstraction
covers: [CAP-3, CAP-4]
okrs: [OKR-1, OKR-2, OKR-3]
invariants: [INV-12]
sources: [docs/records/decisions.md]
companions: []
after: []
refined: false
risk: high
---

# Most findings of the review of a document are right

## Description

The findings of the review by failure on a document are mostly wrong. Story 10.60 made the fixes that a script can make and prove at no cost. This epic holds what needs a new measure, new answers or a new design (D524 ggg).

## Outcome

A writer who reads the findings of the review of a document finds most of them right.

## Invariants

- **INV-12 — Go before a paid run:** IF a paid run has no go of the person who runs the session, THEN the run shall not start.

## Boundaries

- Non-goal: the findings of the review of code.
- Non-goal: the flaws of a design that the review misses.
- Touch point: the older open stories of epic test-evaluate-fix that measure the checks on documents; owner: epic-test-evaluate-fix. They stay there until the maintainer decides.

## Done when

- On the labelled set of story 1, more than half of the findings are right, in each of 3 runs of 1 version.
- The planted failures found on the 25 eval documents do not fall below 78 of 113, the count with the fixes of story 10.60.
- Each of the stories 2 to 7 is done, or is dropped with its measured reason.

## References

- parent — _bmad-output/initiative-review-any-abstraction/initiative-review-any-abstraction.md
- related — _bmad-output/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/tickets/story-most-findings-of-the-review-by-failure-on-a-document-are-rig.md, story 10.60, the fixes made before this epic
- source — local, not published — .workspace/reports/2026-12-30-why-document-findings-are-wrong.md
- source — local, not published — .workspace/reports/2026-12-30-second-look-at-document-findings.md
- source — local, not published — .workspace/reports/2026-12-30-rerun-of-the-2-designs.md

## Notes

- Decision: 2026-12-30 — the simple fixes of wrong findings on documents are made at once, and the rest goes into tickets of its own (D524 ggg).
- Open question: whether a finding that a reader calls minor counts as right in the outcome.
- Open question: whether older open tickets of other epics move into this epic.
- Assumption: more than half is the reading of most, and each bar that a story marks as proposed stands until the maintainer changes it.
