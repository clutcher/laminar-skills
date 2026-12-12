---
id: 89
type: story
title: "Fail fast, logging, and test names for the cases of 1 rule"
after: []
refined: false
hitl: false
---

# Fail fast, logging, and test names for the cases of 1 rule

## Description

Open questions of the maintainer on failing fast against tolerating noisy input, and on rules for logging; and the disagreement between 1 parameterized test per rule in the Java conventions and 1 name per branch in the design text.

## Requirements

Verify: Ready for triage, because the maintainer asked on 2026-11-12. Done when each of the 3 questions has a ruling in the decisions record or a ticket of its own, and the test-name disagreement is ruled.

## References

- source — docs/records/decisions.md, D293

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because a rule and its form, not a cause of a kept finding)
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T3-44: rules on logging are their own work item.
- 2026-12-12: audit correction C-8 and ruling R-6 (same report): the maintainer's ask was given on 2026-11-12 (logging rules are a separate work item, and Fail Fast against Validate at the Boundary against correct behavior is another); this ticket is ready for triage.
