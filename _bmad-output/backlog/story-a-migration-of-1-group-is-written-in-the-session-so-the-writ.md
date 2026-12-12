---
id: 134
type: story
title: "A migration of 1 group is written in the session, so the writer workflow never runs"
parent: backlog
after: []
refined: false
hitl: false
risk: low
---

# A migration of 1 group is written in the session, so the writer workflow never runs

## Description

When a design migration has only 1 group, the session writes the code itself, so the writer workflow and its self-check never run. Make the design skill start the writer workflow for 1 group as well.

## Requirements

Verify: Done when a fake run of the design skill on a plan with 1 group starts the writer workflow and its self-check, and a test holds it.

## References

- parent — _bmad-output/backlog/backlog.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T2-9

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T2-9; its sources: rep A23; size S).
