---
id: 152
type: story
title: "The no-caller check counts a doc file as a caller"
parent: backlog
after: []
refined: false
hitl: false
risk: low
---

# The no-caller check counts a doc file as a caller

## Description

The no-caller check of the design skill counts a documentation file as a caller, so a method with no real caller passes.

## Requirements

Verify: Done when a fixture at $0 with a method named only in a documentation file is reported as having no caller.

## References

- parent — _bmad-output/backlog/backlog.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T3-3

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T3-3; its sources: rec 3809; size S).
