---
id: 8
type: story
title: "Clean the decisions record and its archive, and add the caps and the commands to decisions.py"
parent: epic-a-tree-ready-to-publish
after: []
refined: false
hitl: false
risk: high
---

# Clean the decisions record and its archive, and add the caps and the commands to decisions.py

## Description

Bring the decisions record and its archive to the form of D413: per entry the rule, its reason and the idea it rejects, with evidence and debate left to git history. The main file holds OPEN entries and rulings in force, at most 100 entries with a near-cap info above 75, counted in entries only and with no size cap in KB; the archive holds only retired rulings that someone could propose again, at most 60 entries; the rest is dropped. Change `decisions.py` so that `check` enforces both caps, `match` and `show` read both files, and new commands archive, drop and merge an entry, with ids never reused. Fix the `add` command, whose default id writes D-1 where it must take the next id. Fold in the public-fitness wording fixes that the review found in entries of both files.

## Requirements

Verify: Done when `decisions.py check` reports no cap breach, `match` and `show` find an entry of the archive, `add` without `--id` writes the next free id, a test covers each new command and cap, and no id of a dropped entry is reused.

## References

- parent — _bmad-output/.archive/initiative-team-setup/tickets/epic-a-tree-ready-to-publish/epic-a-tree-ready-to-publish.md
- source — docs/records/decisions.md, D413
- source — .workspace/reports/2026-12-09-decisions-review-1.md, 2026-12-09-decisions-review-2.md, 2026-12-09-decisions-review-archive.md (local reports; their keep, archive and drop verdicts are the ground)

## Notes

- A high-risk ticket: a wrong drop loses a ruling for good, so check beyond the criteria that every dropped id has no inbound reference in a tracked file, with the link check of the checklist.
- The archive keeps its own `DL-` ids; they are never reused either.
- 2026-12-09: the caps are those of D413: 100 entries for the main file, a near-cap info above 75, 60 entries for the archive, counts only; the earlier caps of 200 entries or 150 KB no longer hold.
