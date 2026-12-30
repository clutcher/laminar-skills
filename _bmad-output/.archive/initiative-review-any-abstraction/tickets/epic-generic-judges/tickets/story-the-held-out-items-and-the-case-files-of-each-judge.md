---
id: 8
type: story
title: "The held-out items and the case files of each judge"
parent: epic-generic-judges
covers: [E03-REQ-13, E03-REQ-14]
okrs: []
invariants: [INV-5, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The held-out items and the case files of each judge

## Description

Each generic judge has hand-written held-out items from its start, and case files that list its planted failures and the arms of its per-case A/B and its Haiku test. The files are written and read here, and the runs that use them stand in epic E09.

## Requirements

- **E03-REQ-13 — Held-out items:** Each judge shall have hand-written held-out items from its start, and no body shall be tuned on them.
- **E03-REQ-13 — Named apart:** Each case file shall name its held-out items apart from the items that the development reads.
- **E03-REQ-14 — Case files:** Each judge shall have case files that list its planted failures and the arms of its per-case A/B and its Haiku test, written and not run.
- **E03-REQ-14 — Arms:** The case file of the Haiku test shall name the Sonnet arm and the Haiku arm and the held-out items that both read.

## Invariants & Boundaries

- Binding invariants: `INV-5` (failure only), `INV-10` (code review unchanged)
- Must not change: the eval cases of the code review under `plugins/laminar/evals/review/` and the eval cases of today's method judge.
- Fixed by a ruling: every judge starts on Sonnet and moves to Haiku alone only after it matches Sonnet on held-out items it was not tuned on, and effort is no lever in an A/B (AD-18, D335).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-13 | The case files of IM1, IM2, WM1, CF1 and UP1 | Held-out items named apart in each | Read |
| E03-REQ-14 | The case files of IM1, IM2, WM1, CF1 and UP1 | Planted failures and the arms listed, each failure with its section and lines | Read against the eval documents |

Verify: Read each case file against its judge and against the planted failures of the eval documents, and read that no held-out item stands in a body or in a development case.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-generic-judges/epic-generic-judges.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR26, NFR3, NFR4
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-18
- source — docs/records/decisions.md, D143, D265, D335, D467

## Notes

- Paid runs: none; the per-case A/B is story 10.6, the Haiku test is story 10.8 (D495).
- Decision: 2026-12-17 — the title and the scope of this story change from "Held-out items, the per-case A/B and the Haiku test of each judge" to the files only, because the A/B and the Haiku test are runs (D495).
- Decided by D510: the bands of OKR-8 are 2 of 3, 3 of 3 and 3 of 3 runs, and the bands of OKR-9 are held-out items for every judge, 1 judge that matches Sonnet on Haiku and half the judges; the case files hold the arms that read them.
- Decided by D510: each judge has its own gate in phase 2, so each case file names the planted failures and the simple forms that its judge is read against (story 10.6).
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — replaced by story 4.13, which writes the held-out items and case files of the 4 judges in the new form (D503, AD-24).
