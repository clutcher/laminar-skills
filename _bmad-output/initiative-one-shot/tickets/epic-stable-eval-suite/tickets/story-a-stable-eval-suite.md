---
id: 5
type: story
title: "A stable eval suite"
parent: epic-stable-eval-suite
after: [1, 2]
refined: false
hitl: false
---

# A stable eval suite

## Description

Judges move on line order and on the folder path in their message.

## Requirements

Verify: Done when a fresh 3-run suite shows no unstable case.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-stable-eval-suite/epic-stable-eval-suite.md
- source — docs/records/decisions.md, D143

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because it improves the review suite and its gates, which the one-shot measure does not read)
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-5: the S2 lines of 2 method-judge cases fail on every arm of the suite; read them in this story.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-38: the skill record names neither method-judge line that sits on an edge; name both.
- 2026-12-29: the cases that fail in the review suite of 2026-12-29 are story 3.12, by the book first; this story stays about a result that changes between runs.
- 2026-12-30: left open. Missing: a fresh 3-run suite with no unstable case. The suite of release 0.80.3 ran 1 time for each case.
