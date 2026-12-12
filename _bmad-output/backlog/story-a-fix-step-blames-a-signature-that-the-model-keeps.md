---
id: 138
type: story
title: "A fix step blames a signature that the model keeps"
parent: backlog
after: []
refined: false
hitl: false
risk: low
---

# A fix step blames a signature that the model keeps

## Description

A fix step blames a signature that the design model keeps, and the output of the judge does not name the blamed part. This story depends on that judge output; it starts only where the output names the part.

## Requirements

Verify: Done when the judge output names the blamed part and a fix step no longer blames a signature that the model keeps, shown by a fixture at $0.

## References

- parent — _bmad-output/backlog/backlog.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T2-19

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T2-19; its sources: rec 3523, rep A12; size M).
- Conditional on the judge output naming the blamed part.
