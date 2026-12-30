---
id: 16
type: story
title: "An in-round pass on items that change the model"
after: []
refined: false
hitl: false
parent: epic-release-0-81
---

# An in-round pass on items that change the model

## Description

1 model-change pass per round: the design collects the model changes of a round into 1 pass, so an item that a check records as needing a model change reaches the designer in the same round. The earlier count showed few gains and much false work, and the fix cycle of the reference case shows 1 item that was caught by a group check, recorded as needing a model change, and then taken by no pass (item CC5). The story is linked with story 2.46, the cap on re-plans, because both change the same step.

## Requirements

Verify: Done when a script test at $0 holds a round with 2 items that change the model and shows 1 pass that takes both to the designer, a round with none is unchanged, and the same-output gate holds on the stored design runs; where the pass needs a wording change, an eval case that fails on the version before the fix and passes after it, with its clean twin in a shop domain, and the A/B of the skill test-agent-wording.

## References

- related — story 2.46, the cap on re-plans, which changes the same step
- source — the grade report of the fix cycle compare-11 on release 0.80.0 (run folder, outside the repository), item CC5; story 2.22

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because a new agent or rule for the design skill with no fault behind it)
- 2026-12-16: the grade of the fix cycle compare-11 on release 0.80.0 (story 2.22) attributes 1 item of the reference-case run to this ticket (CC5; caught by a group check, recorded as needing a model change, and no pass took it to the designer).
- Was backlog 72. 2026-12-16: the go of the maintainer for the plan of the remaining work puts this story into the epic; its first trigger, the failed fix cycle of story 2.22, has come. Its second trigger, a count where the share grows, is replaced by the grade: the fix cycle shows the item that no pass took.
- 2026-12-16 evidence, state open: commit dff6531c holds an item of a committed group as a late answer until a plan takes it, and the start command carries the self-check answers of a stopped group (script test design-replan-cap, $0); this answers the item that no pass took (CC5) in part. The verify line is not met: no test shows 1 pass that takes 2 items that change the model, and the same-output gate on the stored design runs is not recorded. The db-scheduler run is what still proves it. Linked with story 2.46, which changes the same step.
- 2026-12-18: release 0.80.0 goes out without a full rerun, on the full eval suite, compare-15 against compare-11 and the replays of each fix at $0, and the release notes say that the one-shot run is the test of 0.81 (ruling of 2026-12-18). The verify line of this story is not met, so it is not closed and moves to epic 0.81, where the jobrunr run is its test. Landed in 0.80.0: an item of a committed group is held as a late answer until a plan takes it, and in compare-15 the loop of the project brings open findings of other runs into the next plan as items of committed groups; the 1 pass that takes 2 model changes and the same-output gate are not shown.
- 2026-12-30: left open. Missing: a script test that shows 1 pass that takes 2 items that change the model to the designer.
- 2026-12-30 — Dropped: moved to epic-a-design-passes-in-1-round/story 9.4, by D526 (a).
