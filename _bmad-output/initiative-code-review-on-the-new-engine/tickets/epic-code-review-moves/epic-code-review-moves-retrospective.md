---
epic: epic-code-review-moves
date: 2026-12-30
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospective: the code review runs on the new engine

## Epic summary

- Epic: [epic-code-review-moves](epic-code-review-moves.md). Tickets: 21, of them 13 done and 8 dropped. Pending tickets: none.
- Delivered: the code review on the engine that both reviews share, released with 0.80.3, and 1 skill in place of 2.

## What went well

- **Equal output was proved on real history.** On 2,133 stored runs, all 21,740 messages were equal and 2,356 of 2,380 reports, with the other 24 known. The proof cost no model call, and 1 planted fault turned each row red.
- 1 pass with 6 packages replaced a plan of 2 stages that would have kept old and new forms side by side.
- The full suite found what equal messages could not: 6 cases where a script turned a question into a finding. They were repaired before the release.

## What cost most or went wrong

- **The commit gate ran out of time.** It refused 10 commits for time on 2026-12-29 and 2026-12-30, because the rules checks took 20 to 23 of its 24 seconds. The checks had grown and nothing watched their time. The gate has 50 seconds now (backlog 259), and the checks still grow.
- 16 more commits were refused since 2026-12-25 because `git add` and `git commit` stood in 1 command. A report of 2026-12-25 had proposed 1 line on it, and nobody took it up.
- 7 stories of the 2-stage plan were written and dropped within about 1 day, because the plan was sliced before its idea was settled.
- 6 tickets were still open after the release, 3 of them for a record alone. See the retrospective of epic-step-engine in the initiative review-any-abstraction.

## Environment improvements

- backlog 274, P8: the checks print their time and warn at half of the budget of the gate, and the skill `commit-by-concern` says to stage and to commit in 2 commands.
- backlog 274, P10: a proposal of a retrospective becomes a ticket on the same day.

## Verdict and assumptions

- **accepted-with-open-items**: the switch is released with 0.80.3; what is open moved to stories 8.2 and 8.4.
- Headless: each proposal is only proposed, and the verdict is a machine verdict on the notes of the epic and its tickets. The session log was read by a script, and only for the refused commits.
