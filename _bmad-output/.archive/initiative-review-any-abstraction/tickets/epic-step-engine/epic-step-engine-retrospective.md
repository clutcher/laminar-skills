---
epic: epic-step-engine
date: 2026-12-30
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospective: the step engine

## Epic summary

- Epic: [epic-step-engine](epic-step-engine.md). Tickets: 17, of them 14 done and 3 dropped. Pending tickets: none.
- Delivered: the engine that both reviews run on today: a check is a declaration of steps, each question has its own agent, and a script decides.

## What went well

- The split between questions that a model answers and a decision that a script makes is what later made fixes free to test: a changed script reads the stored answers again at $0.
- A new way to ask needs no change of the engine, and the questions of the unnamed part were replaced on it within 1 day.

## What cost most or went wrong

- **Tickets stayed open for records that nobody made.** All 14 done tickets here waited on clean graded runs and on story 15.24, which stand in other epics. In this initiative 53 tickets closed on 2026-12-30 with a note on a record that falls away, and 3 more in epic-code-review-moves. Causes: the state in-review meant written and not verified, a Verify line named the result of another epic, and the closing rule was read only at the close.
- So the board showed open work that was finished, and 1 pass over all tickets had to find out what was done.

## Environment improvements

- backlog 274, P1: the Verify line names only what its own ticket can show, the builder writes the evidence when the step ends, and `show-status` lists each ticket in review with no evidence.

## Verdict and assumptions

- **accepted-with-open-items**: released with 0.80.3; clean results on documents are the goal of epic-most-findings-of-a-document-are-right.
- Headless: each proposal is only proposed, and the verdict is a machine verdict on the notes of the epic and its tickets. No session log of the build was read for it.
