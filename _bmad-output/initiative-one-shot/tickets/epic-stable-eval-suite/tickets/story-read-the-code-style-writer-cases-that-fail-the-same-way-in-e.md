---
id: 9
type: story
title: "Read the code-style writer cases that fail the same way in every run against their cases"
parent: epic-stable-eval-suite
after: []
refined: false
hitl: false
risk: low
---

# Read the code-style writer cases that fail the same way in every run against their cases

## Description

3 code-style writer cases fail the same way in every run, the repair case forbids a finding that its own task asks for, and the lending smoke case never ran. Read each case against its writer run and rule a fault of the case or of the writer text.

## Requirements

Verify: Done when each of the 3 cases has a ruling read from its stored runs at $0, the repair case no longer forbids the finding its task asks for, and the lending smoke case has run once with its estimate stated first.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-stable-eval-suite/epic-stable-eval-suite.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T2-12

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T2-12; its sources: rec 3216, rec 3162, rep A7; size M).
- Backlog 15 holds the same family; this story reads the cases, and 15 holds the method-judge wording.
- 2026-12-30: left open. Missing: a ruling for each of the 3 cases, the repaired repair case and the 1 run of the lending smoke case.
- 2026-12-30 — Dropped: moved to epic-stable-eval-suite/story 3.8, by D526 (a).
