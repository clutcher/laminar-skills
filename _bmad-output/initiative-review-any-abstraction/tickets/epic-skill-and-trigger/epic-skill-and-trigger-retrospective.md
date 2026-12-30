---
epic: epic-skill-and-trigger
date: 2026-12-30
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospective: the name, the interface and the trigger of the skill

## Epic summary

- Epic: [epic-skill-and-trigger](epic-skill-and-trigger.md). Tickets: 5, of them 2 done and 3 dropped. Pending tickets: none.
- Delivered: the commands of the review by failure, and the check of a skill name against the rules of a host. The skill `abstraction-review` itself went into the skill `review` (D524).

## What went well

- **The trigger eval caught a wrong sentence.** A read of the descriptions recommended 1 sentence in `abstraction-guide` that names the skill `design`. With it, 4 cases started the wrong skill or none in 11 of 12 runs, and without it 11 of 12 runs pass (backlog 256). It was taken out before the release. The comparison cost $1.71.
- The trigger eval also ran on 0.80.2, so 3 cases that fail in 3 of 3 runs were known as old faults.

## What cost most or went wrong

- A name in a description pulls requests to that name, also in a sentence that sends them away. The reader could not see this, because a read starts no session.
- 3 of 5 tickets wrote texts for a skill that no longer exists. Whether 1 or 2 skills ship was ruled after both were written.
- The trigger eval of 0.80.3 passes 29 of 38 cases, and a plain request to review a pull request still does not start `review` each time (backlog 245).

## Environment improvements

- backlog 274, P7: a proposal from the read of the descriptions counts as unproved until the trigger eval ran with it and without it.

## Verdict and assumptions

- **accepted-with-open-items**: released with 0.80.3; the open trigger cases stand in backlog 245, 256, 266 and 270.
- Headless: each proposal is only proposed, and the verdict is a machine verdict on the notes of the epic and its tickets. No session log of the build was read for it.
