---
id: 3
type: story
title: "The fictional brief and the 2 arms of the A/B of the guide"
parent: epic-design-guide
covers: [E07-REQ-10]
okrs: []
invariants: [INV-1, INV-2]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The fictional brief and the 2 arms of the A/B of the guide

## Description

1 fictional brief, the instruction of the arm that writes with the guide, the instruction of the arm that writes without it, and the rule that counts the kept findings of each arm stand written. The run that compares the arms is story 10.11 of epic E09.

## Requirements

- **E07-REQ-10 — Brief and arms:** The epic shall hold 1 fictional brief, the instruction of the arm with the guide, the instruction of the arm without it, and the rule that counts the kept findings of each arm.
- **E07-REQ-10 — Same brief:** The 2 arm instructions shall differ only in the guide, and both shall give the same brief.
- **E07-REQ-10 — Fictional:** The brief shall name no project, client or real product.
- **E07-REQ-10 — Count rule:** The count rule shall count a kept finding only after the verify stage, and shall count the same way for both arms.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words), `INV-2` (no project code)
- Must not change: the guide of story 2.1 and the eval documents.
- Fixed by a ruling: the guide joins the first release only if its A/B shows fewer findings (D432, OKR-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-10 | The 2 arm instructions | Equal apart from the guide | Read both side by side |
| E07-REQ-10 | The brief | No project, client or real product | Read |
| E07-REQ-10 | The count rule | The same rule for both arms, after the verify stage | Read |

Verify: Read the 2 arm instructions side by side and read that they differ only in the guide, then read the count rule.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-design-guide/epic-design-guide.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, OKR-10, section Epic map and release slices, E07
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-16
- source — docs/records/decisions.md, D432, D495

## Notes

- Paid runs: none; the A/B run, with the go of the person who runs the session, is story 10.11 (D495). The band of OKR-10 is D510: fewer findings with the guide, at least 30% fewer, at least 50% fewer.
- Decision: 2026-12-17 — the title and scope change from "The A/B of the guide on 1 fictional brief" to the files only, because the A/B is a run (D495).
- Open question: whether the guide can be short enough to help the writer (OQ-6); the A/B decides the release.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — void in its A/B arms: the guide ships in the first release (D501), and the 1-round goal is read on fictional briefs (D510); story 2.8 keeps the briefs.
