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

Move the 3 manifests. The change-log entry of the consumer contract, the history rows and the release note are written with the pull request, in story 2.29. The note also covers the commits already on `main` after the 0.79.0 version move: the called code shown to the refuter and the verifier, the outside-the-change reading of calls that only moved, and the new index-read case.

## Requirements

Verify: Done when the 3 manifests name 0.80.0 in the version commit and the checklist and the publish check are clean.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D407

## Notes

- 2026-12-12: the 3 manifests moved to 0.80.0 in commit eece41a7; the checklist and the publish check are clean; the consumer contract rows are not reached, because --paths only gains an optional path#method form and scope.paths still prints bare path prefixes. The deploy, the push and the pull request wait on stories 2.8 and 2.22, by the ruling on proving the release before any push; the deploy (claude plugin marketplace update laminar-skills, claude plugin update laminar@laminar-skills, then a restart by the person) follows the merge of the release pull request.
- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because one-shot, the release.
- 2026-12-12: audit item T1-7 and correction C-1 (.workspace/reports/2026-12-12-audit-merged.md): this story closes at the version commit, because its earlier Verify asked for the push and the pull request, while 2.8 and 2.22 wait on 2.9 and the push waits on both; the push, the pull request, the deploy and the change-log entry are story 2.29.
- 2026-12-12: evidence for the closing rule: commit eece41a7 (chore(release): move the plugin to 0.80.0) changes the 3 manifests, `.claude-plugin/marketplace.json`, `plugins/laminar/.claude-plugin/plugin.json` and `plugins/laminar/plugin.json`, to 0.80.0 (git show --stat on the epic branch); the checklist and the publish check are clean by the note of 2026-12-12 above.
