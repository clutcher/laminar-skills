---
id: 42
type: story
title: "A writer answer for a finding a fact shows false"
after: []
refined: false
hitl: false
parent: epic-release-0-80-0
---

# A writer answer for a finding a fact shows false

## Description

`rule-says-otherwise` needs a named rule, so a self-check finding that a writer thinks is wrong falls to changes-the-model. The idea is that a writer may reject a finding only with the evidence that the check of the finding names: the evidence is the fact that the check names, and a general rule such as a naming rule is no evidence against a review that judges otherwise. In the reference case, a self-check answered rule-says-otherwise on a general naming rule after a rename, and the review judged otherwise (item L6). Touches `design-writer.md` and the evidence script.

## Requirements

Verify: Done when a script test holds that the evidence script refuses a rejection with evidence the check of the finding does not name, and accepts one with the named fact; and an eval case that fails on the version before the fix and passes after it, with its clean twin in a shop domain, and the A/B of the skill test-agent-wording hold the writer wording.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because no ruling is in sight, and no compare run has shown it as a cause)
- 2026-12-16: the grade of the fix cycle compare-11 on release 0.80.0 (story 2.22) attributes 1 item of the reference-case run to this ticket (L6; a self-check answered rule-says-otherwise on a general naming rule after a rename, and the review judges otherwise).
- Was backlog 76. 2026-12-16: the go of the maintainer for the plan of the remaining work puts this story into the epic; its first trigger, the failed fix cycle of story 2.22, has come. The old block was the maintainer's ruling on the guard; the go of 2026-12-16 with the idea that a writer rejects a finding only with the evidence that the check names is that ruling.
