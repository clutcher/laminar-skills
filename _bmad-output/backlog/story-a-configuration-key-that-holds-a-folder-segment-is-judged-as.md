---
id: 140
type: story
title: "A configuration key that holds a folder segment is judged as an id"
parent: backlog
after: []
refined: false
hitl: false
risk: low
---

# A configuration key that holds a folder segment is judged as an id

## Description

A configuration key that holds a folder segment is judged as an id, which is a wrong finding. Teach the judge or the script to tell a folder segment from an id.

## Requirements

Verify: Done when an eval case with such a key raises no id finding, and its wording test passes with its controls.

## References

- parent — _bmad-output/backlog/backlog.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T2-25

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T2-25; its sources: rep A4; size S).
