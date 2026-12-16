---
id: 4
type: story
title: "The graded runs of the thin slice"
parent: epic-thin-slice
covers: [E01-REQ-18, E01-REQ-21]
okrs: [OKR-1, OKR-2, OKR-3, OKR-6, OKR-7]
invariants: [INV-5, INV-12]
context: [_bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [5, 7, 9, 14, 15]
refined: true
hitl: true
risk: high
---

# The graded runs of the thin slice

## Description

The paid extraction of each eval document runs end to end through the verify stage and is graded by the document grader. A person gives the go of each paid run, because the person who runs the session pays for it.

## Requirements

- **E01-REQ-21 (INV-12) — Go first:** IF a paid run has no go of the person who runs the session, THEN the run shall not start.
- **E01-REQ-21 (INV-12) — Estimate:** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E01-REQ-18 (OKR-1) — Planted kept:** WHEN 3 graded runs finish, at least 2 shall keep the planted Prediction Failures after the verify stage.
- **E01-REQ-18 (OKR-2) — Simple forms:** WHEN a graded run finishes, it shall keep 0 findings on the forms the book calls simple.
- **E01-REQ-18 (OKR-3) — Invented names:** WHEN a graded run finishes, it shall keep 0 findings on an invented name.
- **E01-REQ-18 — Place:** Each kept finding shall name its section and lines.
- **E01-REQ-18 (OKR-6, OKR-7) — Cost:** WHEN a graded run finishes, its measured cost per stage, per run and per planted failure kept shall be recorded against the plan.
- **E01-REQ-18 — Verifier share:** The record shall hold the share of the verifier in the cost of the run.
- **E01-REQ-18 — Held-out part:** The graded runs shall read the held-out part of the eval documents, and no tuning shall read it.

## Invariants & Boundaries

- Binding invariants: `INV-5` (failure only), `INV-12` (paid runs within limits)
- Must not change: the bodies of the judge, the extractor, the refuter and the verifier during a graded run; a change after a run needs a new wording-test record and a new set of runs.
- Fixed by a ruling: the gate of 2 of 3 graded runs that read a held-out part no tuning reads (D476, D467), Opus for the verifier (D471).
- Left to the maintainer: the bands of OKR-6 and OKR-7 (OQ-13, OQ-14), read after the first graded run.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-18 | 3 graded runs of the eval documents | At least 2 keep the planted failures, with 0 simple-form and 0 invented-name findings | Grader of story 7.15 |
| E01-REQ-18 | The transcripts of the runs | Cost per stage, per run, per planted failure kept; verifier share | Cost read of the skill `run-eval` |
| E01-REQ-21 | A proposed paid run | The estimate is stated; the run waits for the go | Session record |

Verify: Read the graded report of each run and the cost record against the plan, and read that at least 2 of 3 runs pass the gate.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, NFR1, OKR-1, OKR-2, OKR-3, OKR-6, OKR-7
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section Cost model, section The thin slice E01
- source — docs/records/decisions.md, D427, D431, D467, D471

## Notes

- Paid runs, each under the spending limits of the person who runs the session (INV-12), by `.claude/rules/session-work.md`, section 3: the graded runs of the eval documents, about $1 each by the cost model, 1 for each architect template (the count comes from `list_templates.py`); 2 more runs of each for the gate of 2 of 3; the held-out runs; the development reruns while the bodies are tuned. The estimate of the architecture for all paid runs of E01 is about $25 to $40.
- hitl: a person gives the go of each paid run and reads the bands of OKR-6 and OKR-7 after the first run.
- Settled by D475: OKR-7 Good, at most $4 a run, is read as a target; the estimate for 5 judges on Sonnet is about $6.27, which lands at Passable, and the estimate for check P1 alone is about $2.15.
