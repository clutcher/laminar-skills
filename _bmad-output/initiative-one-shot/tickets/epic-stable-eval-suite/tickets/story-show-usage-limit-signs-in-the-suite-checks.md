---
id: 1
type: story
title: "Show usage-limit signs in the suite checks"
parent: epic-stable-eval-suite
after: []
refined: true
hitl: false
risk: medium
---

# Show usage-limit signs in the suite checks

## Description

A suite run that hit the usage limit of the account shows its bad runs, because a usage limit does not set the error of a workflow run.

## Requirements

- **REQ-01 — Limit lines:** the suite checks of `run-eval` shall read the usage-limit lines in the workflow logs.
- **REQ-02 — Not run:** the suite checks shall report each not-run entry of the judge stage.
- **REQ-03 — Not verified:** the suite checks shall report each not-verified entry of the verify stage.
- **REQ-04 — Bad run:** IF a case shows a limit line, a not-run entry or a not-verified entry, THEN the suite checks shall mark it a bad run.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 to REQ-04 | A stored run that hit the usage limit | Each affected case is marked as a bad run | Run of the suite checks |
| REQ-04 | A stored run with no limit | No case is marked as a bad run | Run of the suite checks |

Verify: A stored run with a limit shows its bad runs.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-stable-eval-suite/epic-stable-eval-suite.md

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority medium, drop, because it improves the review suite and its gates, which the one-shot measure does not read)
- 2026-12-30: left open. Missing: a suite check that reads the usage-limit lines. `run-eval` asks the operator to check by hand only.
- 2026-12-30 — Dropped: moved to epic-stable-eval-suite/story 3.18, by D526 (a).
