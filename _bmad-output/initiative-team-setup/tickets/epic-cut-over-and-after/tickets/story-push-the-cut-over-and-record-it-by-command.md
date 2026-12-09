---
id: 2
type: story
title: "Push the cut-over and record it by command"
parent: epic-cut-over-and-after
after: [1]
refined: false
hitl: true
---

# Push the cut-over and record it by command

## Description

Push a feature branch with the cut-over, open its pull request and land it on `main` by the admin bypass of the maintainer, or after the approving review of the code owner where another person opens it, then write the cut-over record with the output of each check.

## Requirements

Verify: Done when the publish check over the range is clean, the local and the remote hash of `main` are equal, the guard denies `git push origin main`, and the first pull request reads review required and blocked before any review.

## References

- parent — _bmad-output/initiative-team-setup/tickets/epic-cut-over-and-after/epic-cut-over-and-after.md
- source — docs/records/decisions.md, D358, D374

## Notes

- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because team setup.
- The push rule by D420: a push to `main` and a force push stay blocked for every session; an exception is run by the maintainer in a terminal.
- 2026-12-09 status: draft, blocked. Left: everything; waits on the landing (3.1) and the yes of the maintainer to the push.
