---
epic: epic-extraction-by-scripts
date: 2026-12-30
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospective: the extraction by scripts and small questions

## Epic summary

- Epic: [epic-extraction-by-scripts](epic-extraction-by-scripts.md). Tickets: 9, all done. Pending tickets: none.
- Delivered: a script reader for each form with a grammar, small questions for plain text, and a readable file that a person can correct before a finding rests on it.

## What went well

- A script reads the same document the same way: at $0, the 25 eval documents were stable over 3 runs, with 895 of 1,190 expected abstractions found before any text answer.
- It replaced an agent by scripts wherever the text has a grammar, which made that part free and testable.

## What cost most or went wrong

- Wrong input makes wrong findings. Part of the 7 script fixes of 2026-12-30 are repairs of readers and joins, and none of these faults was seen by the unit tests, because a test holds only the forms its writer thought of.
- All 9 tickets waited on graded runs of another epic. See the [retrospective of epic-step-engine](../epic-step-engine/epic-step-engine-retrospective.md).

## Environment improvements

- backlog 274, P1. The order to repair the reading and the script before the wording already stands in `improve-question`, step 1.

## Verdict and assumptions

- **accepted-with-open-items**: released with 0.80.3; its measure on all 25 documents is story 7.8.
- Headless: each proposal is only proposed, and the verdict is a machine verdict on the notes of the epic and its tickets. No session log of the build was read for it.
