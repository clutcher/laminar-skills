---
id: 142
type: story
title: "Wording defects of the review bodies and the confidence of the module judge"
parent: backlog
after: []
refined: false
hitl: false
risk: low
---

# Wording defects of the review bodies and the confidence of the module judge

## Description

Some lines of the review bodies have 2 readings (the refuter line 17, and lines of the class, comment, decision, method, verifier and test-method judges), and the module judge sets its confidence by `childCount`, which the refuter and the verifier never see.

## Requirements

Verify: Done when each line has 1 reading by the test of 2 readings of the prose rules and its wording test passes, and the confidence of the module judge is ruled.

## References

- parent — _bmad-output/backlog/backlog.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T2-30

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T2-30; its sources: rep A26, rep A27; size M).
- N27 stays in backlog 125.
- 2026-12-30 — related: story 8.12 of the initiative one-shot reads this ticket. It stays here and is not taken in.
