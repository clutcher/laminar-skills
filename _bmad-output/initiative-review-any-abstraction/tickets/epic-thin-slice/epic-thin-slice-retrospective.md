---
epic: epic-thin-slice
date: 2026-12-30
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospective: the first check of the smaller engine, written before anything ran

## Epic summary

- Epic: [epic-thin-slice](epic-thin-slice.md). Tickets: 28, of them 7 done and 21 dropped. Pending tickets: none.
- Delivered: the forms that the engine still stands on, which are the abstraction, the plan, the results step and the report. The rest of its files were written again by later epics.

## What went well

- The eval documents of story 7.6 and the vocabulary rule were kept through both rebuilds, because they describe the book and not the engine.
- Each decision names the ruling behind it, so every dropped ticket says which ruling replaced it.

## What cost most or went wrong

- **Text was built on a design that nobody had run.** D495 let phase 1 write everything and run nothing. The design then changed 3 times on paper: the smaller engine (D498, D501), the step engine (D519, D520) and the extraction by scripts (D523). 21 of the 28 tickets here and 10 of the 11 of epic-generic-judges were dropped, most of them written and never run. Cause: the questions and the extraction were the open risk, and no small run tested them first.
- 7 tickets stayed in review until 2026-12-30, because the read that their Verify line asks for was never recorded. The count and the cause stand in the [retrospective of epic-step-engine](../epic-step-engine/epic-step-engine-retrospective.md).

## Environment improvements

- backlog 274, P2: the first story of a plan with a new engine runs 1 small case from start to end, before other stories are written on it.

## Verdict and assumptions

- **accepted-with-open-items**: the engine is released with 0.80.3, and D526 (b) takes that release as the proof of the 7 tickets with a missing record.
- Headless: each proposal is only proposed, and the verdict is a machine verdict on the notes of the epic and its tickets. No session log of the build was read for it.
