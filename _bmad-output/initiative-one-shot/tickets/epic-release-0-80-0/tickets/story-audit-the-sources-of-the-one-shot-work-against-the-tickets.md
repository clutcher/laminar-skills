---
id: 24
type: story
title: "Audit the sources of the one-shot work against the tickets"
parent: epic-release-0-80-0
after: [8]
refined: false
hitl: true
---

# Audit the sources of the one-shot work against the tickets

## Description

At $0, read the records, the rulings, the reports, the plans and the briefs since 2026-11-01, and the maintainer's own messages in the session transcripts. List each commitment, ruling or open item that no ticket covers and each ticket that a later ruling contradicts, with its source and date. Show the list to the maintainer before any ticket is filed; then file and update the tickets, and merge the pending rulings into the decisions record before the pull request.

## Requirements

Verify: Done when the list was shown to the maintainer, each item on it is filed as a ticket, updated or ruled out, and the pending rulings stand in the decisions record.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md

## Notes

- 2026-12-12: ruling: this audit runs after the release suite of story 2.8 and before the fix cycles of story 2.22; no ticket is filed before the maintainer has seen the list.
- 2026-12-12: the list of this story is the merged audit (.workspace/reports/2026-12-12-audit-merged.md); it was filed on 2026-12-12 as stories 2.25 to 2.29, epic-release-0-81, new stories of epic-stable-eval-suite and epic-reference-case, new and updated tickets of the backlog, with the answers of the maintainer in .workspace/rulings-pending/2026-12-11-release-0-80-0.md. The merge of the pending rulings into the decisions record (rows P-1 to P-17 of the audit) is still open.
- 2026-12-12: done: the audit was filed in commit a6a1225d (docs(plan): file the audit of the one-shot work and open the epic of release 0.81), and the pending rulings are merged into the decisions record as D454 to D460 (the ruling lines of 2026-12-12 in .workspace/rulings-pending/2026-12-11-release-0-80-0.md).
