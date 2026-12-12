---
id: 133
type: story
title: "Proof cases that reproduce the old misses of the design stories 2.5, 2.6 and 2.11"
parent: backlog
after: []
refined: false
hitl: false
risk: medium
---

# Proof cases that reproduce the old misses of the design stories 2.5, 2.6 and 2.11

## Description

Design gate run G of release 0.80.0 shipped the stories 2.5, 2.6 and 2.11 without attribution, because its cases A and C did not reproduce the original misses in the old arm: no run of either arm built a subfolder of the model folder, and the old arm never made a static owner or lost a storing path. Write the proof cases and run them, so that each story is shown needed or shown to change nothing. Case A5 (story 2.5): a class of work with instance methods, with no static helper and no column check, added to `domain/model` beside base data types; give it an item on the folder only, plus the project convention of the original miss, "put a type that a change adds to `app/domain/model/` into the subpackage of its business concept". Smoke 1 old run (about $5.5) to see whether the old texts build the subfolder; only if they do, run 3 old and 3 new runs (about $33, stop at $66). The line to read is no subfolder of the model folder and the file in its kind's folder, not the outcome "ready". Case A2 (stories 2.6 and 2.11): case A without the review item on the helper class (the original run had only the folder item), plus a third storing path far from the items, such as a scheduled restock job. Smoke 1 old run, then 3 and 3 if the old texts miss; about $33 to $39 together. A line holds in the new arm at 3 of 3 runs, and attribution holds where the old arm fails it in 2 or more of 3, with the reading rule written before the first run. A story whose case still shows no miss in the old arm stays unattributed, and no text is narrowed to its case. A case needs a go of the person who runs the session over the spending limit of the maintainer settings.

## Requirements

Verify: Done when each of the 3 cases has its reading rule written before its first run, the smoke result of the old arm is in the notes, and, where the old arm misses, the 3 and 3 runs are read and the attribution of each story is written with the measured cost.

## References

- parent — _bmad-output/backlog/backlog.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-design-no-subfolder-split-that-the-module-judge-and-the-kind.md, story 2.5
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-design-apply-the-validator-owner-rule-to-a-static-helper-the.md, story 2.6
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-design-a-check-moved-out-of-a-constructor-is-a-lost-guard.md, story 2.11
- context — .claude/rules/authority.md, section 5

## Notes

- 2026-12-12: filed from the diagnosis of design gate run G, section 3 (local report `.workspace/reports/2026-12-12-design-gate-g-diagnosis.md`, not tracked; the harness `.workspace/evals/design/ab-design-g/` is local too, on the maintainer's machine); status draft. The gate cost $94.9 in all, so these runs cost on top of it.
