---
type: epic
title: "Release 0.81 runs the jobrunr fix cycle and the next one-shot fixes"
parent: initiative-one-shot
sources: [docs/records/decisions.md]
refined: false
status: dropped
---

# Release 0.81 runs the jobrunr fix cycle and the next one-shot fixes

## Description

The jobrunr fix cycle runs on 0.81, after the plugin work that the audit of 2026-12-12 puts next on the one-shot path, and release 0.81.0 is moved.

## Outcome

The jobrunr fix cycle is run and graded item by item on 0.81, the fixes that the audit of 2026-12-12 puts next on the one-shot path are made, and release 0.81.0 holds them.

## Done when

- Every ticket of this epic is done or dropped, the jobrunr fix cycle is graded item by item against the first-stage bar of the initiative, and the version is moved to 0.81.0.

## Boundaries

- Non-goal: the triage of each ticket; every ticket here stays `refined: false` until the triage refines it.
- Non-goal: the db-scheduler fix cycle, which is story 2.22 of epic-release-0-80-0.

## References

- source — docs/records/decisions.md
- source — .workspace/reports/2026-12-12-audit-merged.md, tier T2 and the ruling of 2026-12-12 in .workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 34 (the jobrunr fix cycle moves to release 0.81)
- parent — _bmad-output/initiative-one-shot/initiative-one-shot.md

## Notes

- Decision: 2026-12-12 — the jobrunr fix cycle moves out of story 2.22 of epic-release-0-80-0 into this epic, by the ruling of the maintainer of 2026-12-12 (.workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 34).
- Decision: 2026-12-12 — the T2 items of the audit that its proposal puts into epic-release-0-80-0 after story 2.22 or at the end of the initiative stand here; every other T2 and T3 item stands in the backlog or in the epic that its proposal names.
- 2026-12-30 — Dropped, replaced by D526 (a): no release of this number is planned. The fix cycles and the design rules moved to epic-a-design-passes-in-1-round, the stability of the suite to epic-stable-eval-suite, the wrong findings to story 8.12, and 2 tickets to the backlog (263 and 271).
