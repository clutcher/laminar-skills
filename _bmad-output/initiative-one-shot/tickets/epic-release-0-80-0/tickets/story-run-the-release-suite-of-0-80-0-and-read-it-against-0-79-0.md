---
id: 8
type: story
title: "Run the release suite of 0.80.0 and read it against 0.79.0"
parent: epic-release-0-80-0
after: [9]
refined: false
hitl: false
---

# Run the release suite of 0.80.0 and read it against 0.79.0

## Description

The review suite on a frozen copy, compared case by case with the 0.79.0 suite, with every newly failing line attributed. Watch the bike-rental line whose S2 the checking stage lost by variance of the claim text.

## Requirements

Verify: Done when every newly failing line is attributed and accepted or fixed.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md

## Notes

- 2026-12-12: ruling: the suite runs before any push, on the project-local install of 0.80.0, read case by case against eval-r790b with suite-compare.mjs; a newly failing line attributed to a change of the release is fixed before the push. This replaces the earlier note that it runs after the merge. It runs after the commit of story 9, so story 9 does not wait on it.
- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because one-shot, release gate.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-24: the 2.19 known lines and the owed verify stage were left to the release suite, and this story did not name them; read them in this story if its read is not finished, otherwise in story 2.24.
- 2026-12-12: done: the release suite passes its bar (the ruling lines of 2026-12-12 in .workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 36). Evidence for the Verify line: on the 242 shared cases 229 pass against 224 of eval-r790b; the 5 newly failing cases are attributed as variance (2 on unchanged design judges; 3 on judges whose only change is the summary sentence, whose attribution A/B at 12 calls per arm shows no wording effect: 9/7, 7/6, 9/10, $1.63); the suite cost about $36.6 with the A/B. Reports: the suite under eval-r800, the compare file compare-vs-eval-r790b.txt.
