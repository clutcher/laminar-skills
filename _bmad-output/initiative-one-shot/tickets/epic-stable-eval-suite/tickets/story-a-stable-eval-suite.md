---
id: 5
type: story
title: "A stable eval suite"
parent: epic-stable-eval-suite
after: ["8.10", "8.12", 18]
refined: false
hitl: false
---

# A stable eval suite

## Description

After the last judge has moved, 3 whole suites of the code review run on 1 version. They show whether the suite is stable.

## Requirements

Verify: Done when 3 suites on 1 version show no case that fails and no case that changes, or the maintainer accepted a measured limit that names each case left with its count, and the new cases of the last releases passed in each of the 3 runs.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-stable-eval-suite/epic-stable-eval-suite.md
- source — docs/records/decisions.md, D143
- related — _bmad-output/initiative-one-shot/tickets/epic-release-0-81/tickets/tickets.toml, the older story 6.24 of epic-release-0-81
- related — _bmad-output/initiative-one-shot/tickets/epic-release-0-81/tickets/tickets.toml, the older story 6.25 of epic-release-0-81

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because it improves the review suite and its gates, which the one-shot measure does not read)
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-5: the S2 lines of 2 method-judge cases fail on every arm of the suite; read them in this story.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-38: the skill record names neither method-judge line that sits on an edge; name both.
- 2026-12-29: the cases that fail in the review suite of 2026-12-29 are story 3.12, by the book first; this story stays about a result that changes between runs.
- 2026-12-30: left open. Missing: a fresh 3-run suite with no unstable case. The suite of release 0.80.3 ran 1 time for each case.
- 2026-12-30 — Decision: rewritten by D526 (c); it takes in 6.24, 6.25.
- 2026-12-30 — Decision: by D526 (c) this story waits for the last switches of epic 8, because the split replaces the judges that a suite of today measures.
