---
id: 147
type: story
title: "An operator stop at 6 shape runs leaves no outcome file"
parent: backlog
after: []
refined: false
hitl: false
risk: low
---

# An operator stop at 6 shape runs leaves no outcome file

## Description

An operator stop at 6 shape runs leaves no `outcome.json`, so `grade-one-shot.mjs` stops. Make the grade read a run that was stopped.

## Requirements

Verify: Done when a script test at $0 on a run folder with no outcome file grades it as stopped, and the checklist is clean.

## References

- parent — _bmad-output/backlog/backlog.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T2-48

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T2-48; its sources: rep A13; size S).
