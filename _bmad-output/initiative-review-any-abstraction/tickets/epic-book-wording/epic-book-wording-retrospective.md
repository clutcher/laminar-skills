---
epic: epic-book-wording
date: 2026-12-30
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospective: the book words of the abstraction model

## Epic summary

- Epic: [epic-book-wording](epic-book-wording.md). Tickets: 11, all done. Pending tickets: none.
- Delivered: the 4 terms of the book for the structure of an abstraction in every file, and a rules check that keeps them.

## What went well

- The rename landed with its check, so the old words cannot come back. The commit gate used it on 2026-12-26 and refused a bare word.
- It is the only large epic of the write phase with no dropped ticket. Its rulings came from the book and did not move with the engine.

## What cost most or went wrong

- 4 tickets lacked 1 record, the comparison of the output before and after the rename. By 2026-12-30 the code before the rename was too far away to compare. The comparison was free on the day of the rename.

## Environment improvements

- backlog 274, P1: a comparison of before and after is recorded by the builder on the day, because later it cannot be made.

## Verdict and assumptions

- **accepted-with-open-items**: released with 0.80.3, which D526 (b) takes as the proof of the 4 missing records.
- Headless: each proposal is only proposed, and the verdict is a machine verdict on the notes of the epic and its tickets. No session log of the build was read for it.
