---
id: 106
type: story
title: "Import GitHub Issues into the BMad backlog"
parent: backlog
after: []
refined: false
hitl: false
---

# Import GitHub Issues into the BMad backlog

## Description

A command, a maintainer skill script that uses `gh issue list --json`, run by a person, imports each open issue not yet imported into the BMad backlog through BMad's own tools, records the issue number in the ticket so a second run imports nothing twice, and never writes to GitHub. It is not needed before the first push.

## Requirements

Verify: Done when a run imports each new issue once, a second run imports nothing, and no command of it writes to GitHub.

## References

- parent — _bmad-output/backlog/backlog.md
- source — docs/records/decisions.md, D357, D422

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because a later wish, not part of the cut-over)
- 2026-12-09 status: draft, rewritten by the ruling D422: tickets come from GitHub Issues into the BMad backlog, 1 way, and the ticket is no longer blocked.
