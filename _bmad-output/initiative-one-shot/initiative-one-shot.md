---
type: initiative
title: "The design skill reaches 0 findings in 1 pass on the reference case"
sources: [docs/records/decisions.md]
---

# The design skill reaches 0 findings in 1 pass on the reference case

## Description

The one-shot work: a design and the code written from it get 0 findings from the review in 1 pass on the reference case, with the review as it is now. It holds the measurement of the reference case, the release 0.80.0 with the design-skill faults, a stable eval suite, and the split of the review judges.

## Outcome

The design skill gives code that the review passes in 1 pass on the reference case.

## Done when

- The full one-shot runs of the reference case are graded with 0 kept findings, or every kept finding is attributed to a ticket.

## Boundaries

- Non-goal: the triage of each ticket; every ticket here stays `refined: false` until the triage refines it.

## References

- source — docs/records/decisions.md

## Notes

- Decision: 2026-12-07 — the reference-case epic comes first in the build order, because the release epic waits on the diagnosis of its compare runs. Only its full one-shot runs wait on the release 0.80.0, so the reference-case epic also declares the release epic; the order conflict this reports is accepted, because the 2 epics wait on each other only through different tickets.
- Decision: 2026-12-07 — the full one-shot runs of the reference case come after the release 0.80.0, which itself comes after the diagnosis of the compare runs.
- Decision: 2026-12-09 — the full one-shot runs of the reference case move from the reference-case epic to the release epic as its last story (id 22), waiting on the version move (2.9), so the reference-case epic no longer waits on the release epic; this replaces the 2026-12-07 declaration and accepted order conflict above.
- Decision: 2026-12-07 — the stable eval suite and the judge split have no `after` link between them.
