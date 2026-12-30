---
type: epic
title: "Most findings of the review of a document are right"
parent: initiative-one-shot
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
- Touch point: the suite of the code review; owner: epic-stable-eval-suite.

## Done when

- On the labelled set of story 1, more than half of the findings are right, in each of 3 runs of 1 version.
- The planted failures found on the 25 eval documents do not fall below 78 of 113, the count with the fixes of story 10.60.
- Each of the stories 2 to 7 is done, or is dropped with its measured reason.
- Each check of the document review has 3 runs on the eval documents, and its wrong findings are read.
- The report names each file that the review could not read.

## References

- parent — _bmad-output/initiative-one-shot/initiative-one-shot.md
- related — _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md, where this epic started
- related — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/tickets/story-most-findings-of-the-review-by-failure-on-a-document-are-rig.md, story 10.60, the fixes made before this epic
- source — local, not published — .workspace/reports/2026-12-30-why-document-findings-are-wrong.md
- source — local, not published — .workspace/reports/2026-12-30-second-look-at-document-findings.md
- source — local, not published — .workspace/reports/2026-12-30-rerun-of-the-2-designs.md

## Notes

- Decision: 2026-12-30 — the simple fixes of wrong findings on documents are made at once, and the rest goes into tickets of its own (D524 ggg).
- Open question: whether a finding that a reader calls minor counts as right in the outcome.
- Decision: 2026-12-30 — D526 (a): the epic moves into the initiative one-shot, where its id is 7 and no longer 16. The stories 8 to 13 take in what is still wanted on documents of the epics test-evaluate-fix, eval-documents, rulings-of-the-write-phase and settled-engine. OKR-1 to OKR-3 and CAP-3 and CAP-4 stay with the closed initiative, and *Done when* holds the measures.
- Assumption: more than half is the reading of most, and each bar that a story marks as proposed stands until the maintainer changes it.
