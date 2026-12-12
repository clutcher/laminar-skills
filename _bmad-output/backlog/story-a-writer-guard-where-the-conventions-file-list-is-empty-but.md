---
id: 145
type: story
title: "A writer guard where the conventions file list is empty but the conventions folder exists"
parent: backlog
after: []
refined: false
hitl: false
risk: low
---

# A writer guard where the conventions file list is empty but the conventions folder exists

## Description

A writer guard fires where `decisions.conventions.files` is empty while the conventions folder exists. Read the folder in that case.

## Requirements

Verify: Done when a fixture at $0 with an empty list and an existing conventions folder gives the writer the conventions, and a test holds it.

## References

- parent — _bmad-output/backlog/backlog.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T2-45

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T2-45; its sources: rep A14; size S).
