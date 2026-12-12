---
id: 1
type: story
title: "Test judge wordings for 3 forms the book leaves open"
after: []
refined: false
hitl: false
---

# Test judge wordings for 3 forms the book leaves open

## Description

The test-method judge raises an assertion in the Given that only confirms the setup. It does not raise a check of a call on a substitute with an argument captor, because its read-back clause reads the captor as a read-back. The method judge raises a query that writes a log line.

## Requirements

Verify: Done when 3 wordings land in `judge-test-method.md` and `judge-method.md` with their wording tests, or each is ruled out.

## References

- source — docs/records/decisions.md, D282

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority medium, drop, because a gap seen on the eval suite or in reading, not a finding kept after round 1 of a design)
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-7: the method judge still raises a query that writes a log line (the fix of D282 is owed).
- 2026-12-12: audit correction C-6 (same report): the log-line form is settled on the verifier side (`verifier.md`, line 77); keep the method-judge side and the other 2 forms open.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T3-14: the stub that throws on any matcher (run-003 U173) is unruled; rule it here.
