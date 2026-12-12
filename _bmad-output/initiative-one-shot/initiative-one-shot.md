---
type: initiative
title: "The design skill fix cycle reaches 0 kept findings on the reference cases"
sources: [docs/records/decisions.md]
---

# The design skill fix cycle reaches 0 kept findings on the reference cases

## Description

The one-shot work: the design plans the fix of every finding that the review raises on existing code, the writers apply it, and the next review keeps 0 findings, on the reference cases, with the review as it is now. It holds the measurement of the reference case, the release 0.80.0 with the design-skill faults, a stable eval suite, and the split of the review judges.

## Goal

The goal is a fix cycle: the review finds issues on existing code, the design plans the fix of all of them, the writers apply it, and the next review keeps 0 findings. The end goal is 0 kept findings after 1 redesign; the first stage is the staged bar of 2026-11-18, which the done-when below holds. The final code of a real case is the input of the cycle and never an oracle of 0 findings. A wrong finding, or one outside the change, in the first review never counts against the design.

## Outcome

The design skill fixes what the review finds on existing code, so that the next review keeps 0 findings on the reference cases; the end goal is reached in stages.

## Done when

- End goal: the fix cycle of each real case gives 0 kept findings in the next review after 1 redesign.
- First stage, the staged bar of 2026-11-18: 0 to 10 method or variable findings after the first redesign, a second design round, then a stable 0, which is 0 in 2 review runs or in 4 of 5.
- Release 0.80.0 passes where its db-scheduler fix cycle is clearly better than compare-10 on 0.79.0 (22 open items, 4 escaped misses, 11 caught and left open), item by item.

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
- Decision: 2026-12-12 — the end goal stays 0 kept findings after 1 redesign; the staged bar of 2026-11-18 is its first stage, and release 0.80.0 passes where its db-scheduler fix cycle is clearly better than compare-10 item by item (.workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 27). This replaces the first-stage bar of the earlier decision of the same date.
- Decision: 2026-12-12 — the jobrunr fix cycle moves to release 0.81, a new epic of this initiative (epic-release-0-81), by the maintainer's go (.workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 34); the effort A/Bs and the track C redo stay in the backlog until the one-shot bar holds (same file, line 30).
- Decision: 2026-12-12 — the audit of the sources of the one-shot work (.workspace/reports/2026-12-12-audit-merged.md) is filed: T1 items as stories 2.25 to 2.29 of epic-release-0-80-0, T2 items into epic-release-0-81, epic-stable-eval-suite, epic-reference-case or the backlog by the audit's proposal, T3 items into the backlog; the ticket corrections C-1 to C-25 are applied to the tickets, and no ticket is dropped by a triage hint (ruling of 2026-12-07).
- Decision: 2026-12-12 — a count never decides a design question at any scale; an Unnamed Part failure or a mixed level of abstraction decides, and the words of 2026-11-12 on counts bind nothing beyond that (.workspace/rulings-pending/2026-12-11-release-0-80-0.md, lines 28 and 31 to 32).
