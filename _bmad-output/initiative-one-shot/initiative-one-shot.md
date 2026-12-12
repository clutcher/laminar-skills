---
type: initiative
title: "The design skill reaches 0 findings in 1 pass on the reference case"
sources: [docs/records/decisions.md]
---

# The design skill reaches 0 findings in 1 pass on the reference case

## Description

The one-shot work: a design and the code written from it get 0 findings from the review in 1 pass on the reference case, with the review as it is now. It holds the measurement of the reference case, the release 0.80.0 with the design-skill faults, a stable eval suite, and the split of the review judges.

## Goal

The goal is a fix cycle: the review finds issues on existing code, the design plans the fix of all of them, the writers apply it, and the next review keeps 0 findings. The first-stage bar is the done-when below: 0 kept findings, or every kept finding attributed to a ticket. The final code of a real case is the input of the cycle and never an oracle of 0 findings. A wrong finding, or one outside the change, in the first review never counts against the design.

## Outcome

The design skill gives code that the review passes in 1 pass on the reference case.

## Done when

- The fix cycles of the real cases run on 0.80.0 are graded item by item, and the next review keeps 0 findings, or every kept finding is attributed to a ticket.

## Boundaries

- Non-goal: the triage of each ticket; every ticket here stays `refined: false` until the triage refines it.

## References

- source — docs/records/decisions.md

## Notes

- Decision: 2026-12-07 — the reference-case epic comes first in the build order, because the release epic waits on the diagnosis of its compare runs. Only its full one-shot runs wait on the release 0.80.0, so the reference-case epic also declares the release epic; the order conflict this reports is accepted, because the 2 epics wait on each other only through different tickets.
- Decision: 2026-12-07 — the full one-shot runs of the reference case come after the release 0.80.0, which itself comes after the diagnosis of the compare runs.
- Decision: 2026-12-09 — the full one-shot runs of the reference case move from the reference-case epic to the release epic as its last story (id 22), waiting on the version move (2.9), so the reference-case epic no longer waits on the release epic; this replaces the 2026-12-07 declaration and accepted order conflict above.
- Decision: 2026-12-07 — the stable eval suite and the judge split have no `after` link between them.
- Decision: 2026-12-12 — the goal of the one-shot work is the fix cycle (review finds issues on existing code; the design plans the fix of all of them; the writers apply it; the next review keeps 0). The first-stage bar is 0 kept findings, or every kept finding attributed to a ticket. The final code of a real case is the input and never an oracle; a wrong finding or one outside the change in the first review never counts against the design. The 2 design-only reruns are dropped, because they test a feature design and not the fix cycle.
- Decision: 2026-12-12 — release 0.80.0 is proven before any push, loaded from the epic worktree and never published first; the release suite (story 2.8) and the fix cycles (story 2.22) run there, and the branch is pushed only after they pass.
