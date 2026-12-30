---
epic: epic-test-evaluate-fix
date: 2026-12-30
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospective: measure, improve and release

## Epic summary

- Epic: [epic-test-evaluate-fix](epic-test-evaluate-fix.md). Tickets: 46, of them 9 done and 37 dropped. Pending tickets: none.
- Delivered: release 0.80.3, the measures of the questions, and the skills `improve-question`, `prepare-release` and `show-status`.

## What went well

- 1 yes for all of release 1 with a dollar limit replaced a question before each paid run.
- The method became a skill while it was used: a smoke can stop a form, 3 runs choose one, and unread lists confirm it. An early result of 15 of 22 fell to 9, 11 and 9 of 23 in 3 new runs, and since then 1 run chooses nothing (D524 t).
- The page of `prepare-release` gives 1 view of the release: $68.09 measured, what is open, and what needs a person.

## What cost most or went wrong

- **Quality on real documents was measured last.** The goal was at least half right. With 0.80.3, 2 test designs gave 33 findings with 1 right, and the trial of the architect gave 23 with 6 right, 5 arguable and 12 wrong. A judge had already found 4 of 76 results useful on 5 real documents by 2026-12-25.
- **The proof used the documents that shaped the fix.** The 7 script fixes were found on the same 28 documents on which they were counted, and the rerun used the same 2 designs. Fewer wrong findings there, 20 against 24 to 28, do not show the same on a new document.
- **A paid rerun answered what a replay answers.** `run-eval` already says that a script change is confirmed at no agent cost. The replay of the fixed scripts on stored answers, at $0, gave the cleanest proof: 32 findings became 24, and all 8 that went were wrong. The paid rerun cost $4.11, and what it added is the spread between runs.
- A session that operated the runs mistyped a path, and 1 workflow had to start again. A later suite took Sonnet as the operator for this reason, and the default of `run-headless.mjs` is still Haiku.
- The order of the work was ruled again several times in the notes, and the older notes stayed. The running sum of the paid runs stops at $4.19 on 2026-12-26.

## Environment improvements

- backlog 274, P4: a repair of a script is proved on unread documents too, as a question already is.
- backlog 274, P5: the estimate says what a replay at $0 cannot answer, because the rule alone was not followed.
- backlog 274, P6: a script gives the operator session its commands with full paths.
- The skill `improve-question`, step 2, already holds the goal for real documents. Nothing to add there.

## Verdict and assumptions

- **accepted-with-open-items**: release 1 is out with 0.80.3; the open measures moved to the epics 7, 8 and 9 of the initiative one-shot and to backlog 265 to 269.
- Headless: each proposal is only proposed, and the verdict is a machine verdict on the notes of the epic and its tickets. No session log of the build was read for it.
