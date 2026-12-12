---
id: 9
type: story
title: "Move the version to 0.80.0"
parent: epic-release-0-80-0
after: [5, 6, 2, 3, 4, 7, 1, 10, 11, 12, 13, 14, 16, 19, 20, 21, 23]
refined: false
hitl: false
---

# Move the version to 0.80.0

## Description

Move the 3 manifests, and write the change-log entry of the consumer contract, the history rows and the release note. The note also covers the commits already on `main` after the 0.79.0 version move: the called code shown to the refuter and the verifier, the outside-the-change reading of calls that only moved, and the new index-read case.

## Requirements

Verify: Done when the checklist is clean, the branch is pushed on the yes of the person who runs the session, and the change lands by a pull request.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D407

## Notes

- 2026-12-12: the 3 manifests moved to 0.80.0 in commit eece41a7; the checklist and the publish check are clean; the consumer contract rows are not reached, because --paths only gains an optional path#method form and scope.paths still prints bare path prefixes. The deploy, the push and the pull request wait on stories 2.8 and 2.22, by the ruling on proving the release before any push; the deploy (claude plugin marketplace update laminar-skills, claude plugin update laminar@laminar-skills, then a restart by the person) follows the merge of the release pull request.
- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because one-shot, the release.
