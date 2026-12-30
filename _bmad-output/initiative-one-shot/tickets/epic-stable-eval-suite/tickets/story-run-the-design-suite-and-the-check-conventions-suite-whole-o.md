---
id: 8
type: story
title: "Run the design suite and the check-conventions suite whole once"
parent: epic-stable-eval-suite
after: ["8.10", "8.12"]
refined: false
hitl: false
risk: medium
---

# Run the design suite and the check-conventions suite whole once

## Description

The design suite and the check-conventions suite never ran whole. After the last judge has moved, both run whole once for a baseline, and each failing line is read by the book first.

## Requirements

Verify: Done when each suite ran whole once with its estimate stated before, each failing line is read by the book and is a fault of the case or a ticket, the 3 code-style writer cases that always fail have their ruling, the repair case no longer forbids the finding that its task asks for, the lending smoke case ran once, the design case renewal-asked-by-a-member-at-the-web-entry has a ruling on whether its limit of 12 children counts new folders, and both baselines stand beside that of the code review.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-stable-eval-suite/epic-stable-eval-suite.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T2-4
- related — _bmad-output/initiative-one-shot/tickets/epic-stable-eval-suite/tickets/story-read-the-code-style-writer-cases-that-fail-the-same-way-in-e.md, the older story 3.9 of epic-stable-eval-suite
- related — _bmad-output/initiative-one-shot/tickets/epic-release-0-81/tickets/tickets.toml, the older story 6.30 of epic-release-0-81

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T2-4; its sources: rec 3712, rep P21; size M).
- A full suite needs the go of the person who pays, by the spending rules of this repository.
- 2026-12-30: left open. Missing: a whole run of the design suite with each failing line attributed, and both baselines stored beside the review baseline. A check-conventions run of 2026-11-19 on 0.78.0 stands in a local report, not published.
- 2026-12-30 — Decision: rewritten by D526 (c); it takes in 3.9, 6.30.
- 2026-12-30 — Decision: by D526 (c) this story waits for the last switches of epic 8, because the shape check of the design suite asks the judges that the split replaces.
