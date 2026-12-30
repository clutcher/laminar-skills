---
id: 271
type: story
title: "Designer and writer sentences that wait for a harder case"
after: []
refined: false
hitl: false
parent: backlog
---

# Designer and writer sentences that wait for a harder case

## Description

The fix of a design finding keeps every output and failure of the old code; a sibling-rename sentence; the sentence of the writer body for a file line of a later group; and the 2 sentences of the kind sequence. Touches `designing.md`, `kind-sequence.md` and `design-writer.md`. The fix cycle of the reference case adds 3 items: a fix that dropped a named failure, a sibling rename done in 1 place only, and the own fix of step 9, whose diff no check reads (items CC2, CC10 and R1). The own fixes of step 9 get a check of their diff.

## Requirements

Verify: Done when an eval case that fails on the version before the fix and passes after it, with its clean twin in a shop domain, and the A/B of the skill test-agent-wording hold the sentence that keeps every output and failure of the old code, the sibling-rename sentence and the writer sentence, a script test holds the check of the diff of an own fix of step 9 (a fix that drops a named failure or leaves a sibling unrenamed is raised), and the same-output gate holds on the stored design runs.

## Notes

- Triage hint (the Analyst's proposal, priority low; not a decision): idea, with the trigger: its own, a case where the old text loses a throw, or a writer stop.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-21: add rechecks for a body that loses a throw and for a test finding with no designed test, and a harder case that could show a lost throw.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-22: 2 notes on the order of the designer's fix moves wait here (rec 2998 of .workspace/decisions.md).
- 2026-12-16: the grade of the fix cycle compare-11 on release 0.80.0 (story 2.22) attributes 3 items of the reference-case run to this ticket (CC2, CC10, R1; a fix that dropped a named failure, a sibling rename done in 1 place only, and the own fix of step 9 with no check of its diff).
- Was backlog 74. 2026-12-16: the go of the maintainer for the plan of the remaining work puts this story into the epic; its first trigger, the failed fix cycle of story 2.22, has come. The old trigger was a case where the old text loses a throw, or a writer stop; the grade shows both (CC2 lost a named failure, and R1 is an own fix of step 9 with no check of its diff).
- 2026-12-16 evidence, state open: the lost-failure part of CC2 is a script check, proven by script tests with a clean twin at $0, in commit f89037ee (tests design-lost-texts-of-bodies and design-kept-behavior; the kept behavior check read the lost failure text with 1 gap, closed there). The sibling-rename sentence, the writer sentence and the check of the diff of an own fix of step 9 have no commit, case or A/B; step 9 is the loop of the project and not of the plugin. Verify not met; the db-scheduler run is what still proves it (items CC2, CC10 and R1). Per the change map (section 2.41): the sibling rename (CC10) got no plugin change, because the answer rules of the project's loop already say to rename the whole set and the rule was not followed; step 9 (R1) got none, because no script of the plugin decides a broken own fix and only the project can fix it (no signature change in step 9, and 1 code review of its diff before the run ends); the wording half is not done, because the script covers the sentence on kept failures and the run shows no miss for the others. A result of a Sonnet agent in package A needed rework (see story 2.35).
- 2026-12-18: release 0.80.0 goes out without a full rerun, on the full eval suite, compare-15 against compare-11 and the replays of each fix at $0, and the release notes say that the one-shot run is the test of 0.81 (ruling of 2026-12-18). The verify line of this story is not met, so it is not closed and moves to epic 0.81, where the jobrunr run is its test. Landed in 0.80.0: the kept behavior check compares the inner text of a body (d1c140db), and a kept test that asserts a lost failure text keeps the defect open and is shown to the answer check (after compare-15); the sibling-rename sentence and the check of the diff of an own fix of step 9 are not done.
- 2026-12-30: left open. Missing: the eval case, the A/B and the script test of the check of the diff of an own fix.
- 2026-12-30 — moved from epic-release-0-81 17 by D526 (a), and its older waits are removed: it waits for a harder case that shows the miss.
