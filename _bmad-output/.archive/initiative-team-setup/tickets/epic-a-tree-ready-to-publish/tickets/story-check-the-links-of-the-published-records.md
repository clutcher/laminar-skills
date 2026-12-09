---
id: 1
type: story
title: "Check the links of the published records"
parent: epic-a-tree-ready-to-publish
after: []
refined: false
hitl: false
---

# Check the links of the published records

## Description

Every D-number that a tracked file cites has a target (`decisions.py check` reports unknown-reference), and no tracked Markdown file links to a repository path that does not exist. The history, the decider-log digest and the hash map are not published, by D368.

## Requirements

Verify: Done when `decisions.py check` reports 0 defects and a check of the relative links of the tracked Markdown files reports 0 dangling paths.

## References

- parent — _bmad-output/.archive/initiative-team-setup/tickets/epic-a-tree-ready-to-publish/epic-a-tree-ready-to-publish.md
- source — docs/records/decisions.md, D368, D376

## Notes

- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because team setup, blocks ticket 2.5.
- 2026-12-09 status: ready-for-dev, rewritten by the ruling D368: only the decisions record and its archive are published, so the history, the decider-log digest and the hash map are not.
- 2026-12-09 note: `decisions.py check` reports 0 defects (11 informational, 0 advisory); the link check of 759 tracked Markdown files tested 5 relative links and found 0 dangling.
