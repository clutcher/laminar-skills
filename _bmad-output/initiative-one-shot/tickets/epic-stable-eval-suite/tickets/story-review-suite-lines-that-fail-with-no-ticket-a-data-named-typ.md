---
id: 10
type: story
title: "Review-suite lines that fail with no ticket: a data-named type and a test with an any-matcher"
parent: epic-stable-eval-suite
after: []
refined: false
hitl: false
risk: low
---

# Review-suite lines that fail with no ticket: a data-named type and a test with an any-matcher

## Description

A data-named type fails in all 3 review suites, and a test with an any-matcher fails with no ticket behind it. Rule each as a fault of the case or of the judge.

## Requirements

Verify: Done when each failing line has a ruling and a ticket or a fix, read from the stored suite runs at $0.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-stable-eval-suite/epic-stable-eval-suite.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T3-27

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T3-27; its sources: rep A38; size S).
- 2026-12-30: left open. Missing: a ruling on each line. `data-named-type-books-carriers` still fails in the suite of 0.80.3; `any-matcher-on-the-pickup-text` passes, with no ruling recorded.
- 2026-12-30 — Dropped: moved to epic-stable-eval-suite/story 3.15, by D526 (a).
