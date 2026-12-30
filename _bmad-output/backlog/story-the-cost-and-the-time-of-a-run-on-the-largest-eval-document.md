---
id: 265
type: story
title: "The cost and the time of a run on the largest eval document"
parent: backlog
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-16, E09-REQ-37, E09-REQ-43]
okrs: [OKR-6, OKR-7, OKR-14]
invariants: [INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: true
risk: medium
---

# The cost and the time of a run on the largest eval document

## Description

The cost per stage, per run and per planted failure found of the graded runs, read from the call labels, is compared with each cost plan, the first graded run becomes the baseline of OKR-6, and the wall time of 1 review of the largest eval document is read against the step of the architect.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, also where the local limits allow it without one (D517 g), THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-16 — Cost (OKR-6, OKR-7):** WHEN a graded run finishes, its measured cost per stage, per run and per planted failure found shall be recorded against the cost plan of that run; OKR-6 shall be read against the first graded run as its baseline (at most it, 25 percent below, 50 percent below), and OKR-7 at most $6.44 as a bound at Passable and 25 and 50 percent below the first measured run (D501, D510).
- **E09-REQ-37 — Stop at 2 times:** IF a run passes 2 times its estimate, THEN it shall stop until the maintainer approves a new estimate, and after each graded run the measured averages shall replace the copied ones of the cost plan (D510).
- **E09-REQ-43 — Time of a run (OKR-14):** WHEN a graded run finishes, its wall time from the start of the extraction to the written report shall be recorded, at most 10 minutes at Good and at most 5 at Excellent, and short enough for the step of the architect at Passable; IF it fails Passable, THEN a grouping of calls shall be weighed again (D498).

## Invariants & Boundaries

- Binding invariants: `INV-12`
- Fixed by a ruling: each paid run compares its own plan with its measured cost per stage and stops at 2 times its estimate (D510); the Haiku prices are confirmed by a measured run before any estimate is trusted (NFR1); a grouping of calls is weighed again only where the time is too long (D498).
- Estimate before the run: `plan` prints the calls and dollars of every stage, about $0.18 to $0.33 and 2.5 to 3.6 minutes for a large document, unmeasured; the go of the person who runs the session comes first.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-16 | The graded runs | The measured cost per stage, run and planted failure is written against each plan | Cost record, read |
| E09-REQ-43 | The largest document | The wall time from the start of the extraction to the report is written | Start and end times, read |

Verify: Done when the cost and the time of each graded run are recorded against the OKR bands, the averages of the cost plan are replaced by the measured ones, and a grouping of calls is decided only where the time fails Passable.

## References

- parent — _bmad-output/backlog/backlog.md
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-17
- source — docs/records/decisions.md, D498, D501, D510

## Notes

- Paid runs: yes, about $0.12 to $0.20 by the cost model; the go of the person who runs the session first.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): starts after the maintainer's review of phase 1 (D495) and, for a paid run, after the go of the person who runs the session (INV-12).
- Decision: 2026-12-24 — rewritten for the step engine (D519, D520) before any run of it.
- Measured: 2026-12-25 — the longest document (instrument shop) took 207, 196 and 185 seconds and $0.287, $0.283 and $0.275 in the 3 runs of version 8, inside 5 minutes (OKR-14) and under $6.44 (OKR-7). A run of 18 documents cost $1.90 to $1.92, about $0.04 to $0.05 for each open planted line found. Open: the checks change now, so the final runs are measured again, and the averages of the cost plan are not shown to be replaced. Source: .workspace/reports/2026-12-25-third-full-review.md, section 6.
- 2026-12-30 — moved from epic-test-evaluate-fix 18 by D526 (a), and its older waits are removed: it waits for no story: the graded runs that it reads are those of story 7.10.
