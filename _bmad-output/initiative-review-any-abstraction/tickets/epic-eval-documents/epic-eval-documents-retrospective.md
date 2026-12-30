---
epic: epic-eval-documents
date: 2026-12-30
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospective: fictional documents grade the review

## Epic summary

- Epic: [epic-eval-documents](epic-eval-documents.md). Tickets: 7, of them 5 done and 2 dropped. Pending tickets: none.
- Delivered: the fictional documents with planted failures and clean forms, and the scripts that measure the extraction and the changed answers at no model cost.

## What went well

- The documents served every engine that came after, because their lines name a failure of the book and not a question of the engine.
- The stored runs of the 25 documents made later fixes free to test: 8 script fixes were compared on them at $0, with no planted failure lost and 5 won, and the 7 that shipped win 3 (report of 2026-12-30, local, not published).

## What cost most or went wrong

- **The documents say too little about real ones.** They kept 75 of 113 planted failures in the run of 0.80.3, while 2 test designs gave 33 findings with 1 right. Planted failures are plain by design, and 49 findings that no line names were judged by nobody.
- The rule of the frozen abstractions file was written, and no case folder holds such a file, so each run still reads its document again. The rule asks for work that no ticket did.
- The read of each planted failure against the book has no record. The same gap on the code cases had a price, by the retrospective of epic-release-0-80-0 of the initiative one-shot.

## Environment improvements

- backlog 274, P3: a case is read by the book by somebody who did not write it, before it counts.
- backlog 274, P4: a fix is proved on documents that shaped no fix.

## Verdict and assumptions

- **accepted-with-open-items**: released with 0.80.3; the missing reads moved to stories 7.8, 7.9 and 7.13.
- Headless: each proposal is only proposed, and the verdict is a machine verdict on the notes of the epic and its tickets. No session log of the build was read for it.
