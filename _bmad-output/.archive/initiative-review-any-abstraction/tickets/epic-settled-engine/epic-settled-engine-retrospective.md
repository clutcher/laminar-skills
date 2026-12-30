---
epic: epic-settled-engine
date: 2026-12-30
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospective: the settled engine is written and tested

## Epic summary

- Epic: [epic-settled-engine](epic-settled-engine.md). Tickets: 29, of them 25 done and 4 dropped. Pending tickets: none.
- Delivered: the engine, the questions, the report, the 4 added checks and the script tests in 1 tree, with a clean checklist.

## What went well

- Lanes with their own files let several builders work at once. The files that everybody needs, such as the vocabulary and the decisions record, had 1 builder at a time.
- 20 of the 25 done tickets closed with their own evidence, many of them by a named test file.

## What cost most or went wrong

- The script tests were written last, for the whole phase. The tree was not clean between the stories, and a fault could not be tied to the story that made it.
- 5 tickets lacked a comparison of the results before and after a move, for the reason in the [retrospective of epic-book-wording](../epic-book-wording/epic-book-wording-retrospective.md).

## Environment improvements

- backlog 274, P1. The rule of `AGENTS.md` that a change runs its own tests before its commit already covers the tests that came last; the phase set it aside by a ruling.

## Verdict and assumptions

- **accepted-with-open-items**: released with 0.80.3; 1 eval line that is owed moved to story 7.9.
- Headless: each proposal is only proposed, and the verdict is a machine verdict on the notes of the epic and its tickets. No session log of the build was read for it.
