---
id: 8
type: story
title: "The fictional briefs of the 1-round goal"
parent: epic-design-guide
covers: [E07-REQ-10]
okrs: []
invariants: [INV-1, INV-2]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [6]
refined: true
hitl: false
risk: low
---

# The fictional briefs of the 1-round goal

## Description

The briefs that story 10.19 gives to the architect: fictional shop briefs, 1 per architecture template for the Excellent band, and the rule that counts the fail results of the first and the second review.

## Requirements

- **E07-REQ-10 — Fictional briefs:** The epic shall hold fictional briefs of a shop for the 1-round goal, at least 1 and 1 per architecture template for the Excellent band, and the rule that counts the fail results of the first and of the second review (OKR-10, D510).

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`
- Must not change: the eval documents; a brief names no project.
- Fixed by a ruling: the goal is a design that passes in 1 round, and at worst 1 fix with the guide gives a second review with 0 fails (D501); the goal blocks the first release at Passable (D510).
- Fixed by the architecture, section The 1-round goal of the guide: the goal is read on fictional briefs of a shop, not on the eval documents, and each brief asks its own go (`.claude/rules/session-work.md`, section 3).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-10 | The briefs | 1 brief stands in the shop domain, at least, and each names no project | Read |
| E07-REQ-10 | The counting rule | It counts the fail results of the first and the second review | Read |

Verify: Read the briefs and the counting rule against OKR-10; the builder runs no architect (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-design-guide/epic-design-guide.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-16
- source — docs/records/decisions.md, D501, D510

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: none: the briefs sit in the ignored folder .workspace/briefs/one-round-goal/ (11 briefs and a README), so the only copy is local.
- Run owed in phase 2: the checklist (story 10.1) and the use of the briefs in the 1-round goal run (story 10.19); the acceptance is not met until then.
- Owed:
  - FOR REVIEW: the builder added counting steps 7 (a brief dodge is no pass) and 10 (the reader marks cause and evidence for D510) and its own band reading (Passable = 0 in round 2 on the gate brief; Good = 0 in round 1 on the gate; Excellent = 0 in round 1 on every brief): check against John's bands in D509 and D510
  - back up .workspace/briefs/ outside the tree
- Decision: 2026-12-23 — the point for review on the counting steps 7 and 10 and on the band reading is ruled by D516 d; story 12.10 writes it.
- 2026-12-30 — Open: the acceptance needs the use of the briefs in the 1-round goal run (story 10.19), which did not run.
- 2026-12-30 — Dropped: moved to epic-a-design-passes-in-1-round/story 9.1, by D526 (a).
