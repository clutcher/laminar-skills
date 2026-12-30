---
id: 9
type: story
title: "Run the fix cycle of the db-scheduler case on 0.80.0"
parent: epic-release-0-81
after: ["2.9", "2.8", "2.24", "2.25", "2.26", "2.28"]
refined: false
hitl: false
---

# Run the fix cycle of the db-scheduler case on 0.80.0

## Description

The goal of the one-shot work is the fix cycle: the review finds issues on existing code, the design plans the fix of all of them, the writers apply it, and the next review keeps 0. Run it on 0.80.0 loaded from the epic worktree, never published first, on the db-scheduler case: a smoke run at $4, then the full run at about $130 to $180, with the go given up to about $185 and a stop at $420. The jobrunr fix cycle moved to release 0.81, and the 2 design-only reruns are dropped. Release 0.80.0 passes where its db-scheduler fix cycle is clearly better than compare-10 on 0.79.0 (22 open items, 4 escaped misses, 11 caught and left open), item by item; the staged bar of 2026-11-18 (0 to 10 method or variable findings after the first redesign, a second design round, then a stable 0) is the first stage of the end goal of 0 kept findings after 1 redesign.

## Requirements

Verify: Done when the db-scheduler fix cycle is graded item by item against compare-10 on 0.79.0, each kept finding marked fixed, wrong, outside the change or attributed to a ticket, the cycle is clearly better than compare-10 item by item, and the maintainer has seen the result before the push.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-81/epic-release-0-81.md
- source — .workspace/reports/2026-12-12-audit-merged.md, items T1-1, T1-2, T1-5, T1-6 and the answers to Q-1 and Q-2
- source — .workspace/rulings-pending/2026-12-11-release-0-80-0.md, lines 25 to 27 and 34

## Notes


- Triage hint (not a decision): none; the keep-or-drop pass of the Analyst held no ticket for this work, because it read the run data as local.
- 2026-12-12: this story also reads the tokens of the check after the ceiling in its full one-shot runs and sets them against the 3.7M subagent tokens of story 2.21, because the paired run of 2.21 reached no check after the ceiling in either arm.
- 2026-12-12: ruling: the goal is the fix cycle, the final code of a real case is the input and never an oracle, and a wrong finding or one outside the change in the first review never counts against the design; the release is proven before any push.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-41: read the design of the first run that raises a performance finding.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-46: check in the smoke run that the path of the review worktree holds no plugin name, because the judges read paths.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-47: headless review sessions print their result and never exit; watch for it in the smoke run, and file a backlog story if it repeats.
- 2026-12-12: bar and go (ruling of the maintainer, .workspace/rulings-pending/2026-12-11-release-0-80-0.md, lines 27 and 34): release 0.80.0 passes where its db-scheduler fix cycle is clearly better than compare-10 item by item; the staged bar of 2026-11-18 is the first stage of the end goal; the go covers up to about $185 with the $4 smoke run first and a stop at $420; the jobrunr fix cycle moved to release 0.81 (epic-release-0-81, story 2).
- 2026-12-12: operator rules (audit of 2026-12-12, .workspace/reports/2026-12-12-audit-merged.md, items T1-2, T1-5, T1-6): the run goes on past a group stop and a new plan question to the re-plan, step 9 and the first review (story 2.28 sets the harness); where a usage limit is hit, wait for the reset and resume by hand with byte-equal inputs (story 2.27 builds the plugin resume); the end lines count `selfCheck.notRun` per group until story 2.26 lands.
- 2026-12-12: audit item T2-3: the one-shot grade matches a finding by its key alone and charges by abstraction span (backlog 43 and 130), so this story grades item by item by hand.
- 2026-12-12: audit correction C-1 and C-2: this story no longer waits on a push; the push and the pull request are story 2.29, which waits on 2.8, 2.22 and 2.24.
- 2026-12-12: in progress: the full run started on the plugin frozen at the epic head edabf9a9 (compare-11), within the go of about $185 and the stop at $420.
- 2026-12-12: story 2.27 moved to release 0.81 as story 6.5 (the ruling lines of 2026-12-12 in .workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 37), so this story no longer waits on it; it uses the operator workaround: wait for the reset after a usage limit, then resume by a fixed leg template, with the run-state script (commit 81497467) that prints the next step and counts a step as finished only where its output is complete or its commit stands, and a cut writer group called again with its uncommitted files as input. The pass rule of story 2.28 holds.
- 2026-12-16: the run compare-11 ended and was graded item by item against compare-10 (grade report in the run folder, outside the repository; ruling line of 2026-12-16 in .workspace/rulings-pending/2026-12-11-release-0-80-0.md). It FAILS its bar by the reading rule fixed before the run: 20 valid open items in the change against 15 (bar at most 7), 16 escaped every check against 4 (bar at most 2), 4 caught and left open against 11 (bar met); about $322 against $130.88. The verdict holds without the 4 weakest valid items (16 against 15). The 5 proposals of the grade are backlog stories 172 to 176; items are attributed to backlog 63, 72, 74, 76 and 148. The Verify line is not met, so the story stays open. Next step: the maintainer decides: a further fix cycle or the release of the passing parts.
- 2026-12-16: this story is the record of the failed run. Its Verify line is not met, so it is not done; the new run is story 2.50, which waits on the stable full suite, and story 2.29 and the jobrunr stories of epic 6 wait on story 2.50 and no longer on this one. The maintainer closes or drops this story.
- 2026-12-18: release 0.80.0 goes out without a full rerun, on the full eval suite, compare-15 against compare-11 and the replays of each fix at $0, and the release notes say that the one-shot run is the test of 0.81 (ruling of 2026-12-18). Record of the db-scheduler fix cycle: compare-11 failed its bar, and compare-12 to compare-15 followed on the fixed plugin. compare-15 (about $117, with the closing reviews) holds 8 valid open items against a bar of 7, 4 escaped against 2, 2 caught and left open against 5, where compare-11 held 20, 16 and 4; of its 44 tracked findings 8 are open, 9 not reported again and 27 fixed. The criteria of the one-shot goal itself, a clean run from start to finish and a next review that finds nothing, are not met and move to 0.81 with the jobrunr run as their test. Landed in 0.80.0 with no ticket of their own: the boundary paths of a review listed with their entry, exit and judged mark in prepare.json, and the fix of member-out-of-reach.
- 2026-12-30: Dropped: the run of this story failed its bar and is the record only. The ruling of 2026-12-16 replaced it by a new run, which is story 6.26 now, and D482 released 0.80.0 without a further run. The Verify line is not met and stays as written.
