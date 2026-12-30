---
epic: epic-extraction-and-coverage
date: 2026-12-30
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospective: a document enters the model with a coverage report

## Epic summary

- Epic: [epic-extraction-and-coverage](epic-extraction-and-coverage.md). Tickets: 7, of them 3 done and 4 dropped. Pending tickets: none.
- Delivered: the coverage report, the change marks and the line with which a project narrows a check.

## What went well

- The rule that nothing is left out in silence was set here, and it outlived the extractor: the readers of epic-extraction-by-scripts still report what they leave out.

## What cost most or went wrong

- The agent that extracted the abstractions was written, its body was ruled at 639 words (D517), and D523 removed it before its first run. The cause is the one in the [retrospective of epic-thin-slice](../epic-thin-slice/epic-thin-slice-retrospective.md).
- All 3 done tickets passed their tests and still stayed open, because a read of 1 file against its source had no record. For 1 of them, a test that was thought missing was there: 6 of 6 pass.

## Environment improvements

- backlog 274, P1 and P2. Nothing of its own.

## Verdict and assumptions

- **accepted-with-open-items**: released with 0.80.3; the clean results on documents are the goal of epic-most-findings-of-a-document-are-right.
- Headless: each proposal is only proposed, and the verdict is a machine verdict on the notes of the epic and its tickets. No session log of the build was read for it.
