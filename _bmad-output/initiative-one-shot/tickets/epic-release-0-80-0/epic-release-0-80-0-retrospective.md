---
epic: epic-release-0-80-0
date: 2026-12-30
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospective: the design-skill faults of the compare runs are fixed

## Epic summary

- Epic: [epic-release-0-80-0](epic-release-0-80-0.md). Tickets: 34, all done. Pending tickets: none.
- Delivered: release 0.80.0, with the repairs of the design skill, the writer and the second look, and many new eval cases.

## What went well

- Each wording change had its record, with the rule of passing written before the first call.
- The bar of the fix cycle was fixed before the run. The run failed it, and the ticket says so in place of a softer bar.

## What cost most or went wrong

- **Many eval cases were written fast and with no review of the maintainer.** On 2026-12-30, 1 reader found 12 of 28 always failing lines wrong by the book. They stand in 11 cases, and 7 of these were added on 1 day, 2026-12-10. Likely cause: the case, its expected line and the new text came from the same work. The lines failed in all 3 compared suites and read as faults of the judges.
- The epic grew while it ran. The failed fix cycle of 2026-12-16 brought its own series of change stories into the release, and then D482 released it without the better second cycle that *Done when* asks for.
- The gate of the design changes cost $94.90, with 2 runs that were cut.

## Environment improvements

- backlog 274, P3: a new case names its book sentence or ruling, and a reader who did not write it confirms it before it counts.
- backlog 274, P9: an epic of a release promises what ships, and a measured outcome stands in an epic of its own.

## Verdict and assumptions

- **accepted-with-open-items**: every ticket is done; the condition on the second cycle fell away by D482.
- Headless: each proposal is only proposed, and the verdict is a machine verdict on the notes of the epic and its tickets. No session log of the build was read for it.
