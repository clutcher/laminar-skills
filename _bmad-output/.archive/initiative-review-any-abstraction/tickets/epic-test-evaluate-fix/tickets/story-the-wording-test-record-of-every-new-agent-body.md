---
id: 3
type: story
title: "The wording-test record of every new agent body"
parent: epic-test-evaluate-fix
covers: [E09-REQ-09, E09-REQ-10, E09-REQ-11, E09-REQ-12]
okrs: []
invariants: [INV-7, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [17, "15.19"]
refined: true
hitl: true
risk: high
---

# The wording-test record of every new agent body

## Description

The agent of each question, those of the text questions included, gets a wording-test record by the skill test-agent-wording, so the commit gate and the pull request hold a record for each text that a model reads (D519). The records come after the graded runs of story 10.17, because a fix from those runs changes a question and asks for its record again (E09-REQ-10).

## Requirements

- **E09-REQ-09 — Wording-test record:** The agent of each question, those of the text questions and of `which-tests-contradict-it` included, shall have a wording-test record before the branch lands.
- **E09-REQ-10 — Record after a change:** IF a question or an agent body changes after its wording-test record, THEN the record shall be made again.
- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, also where the local limits allow it without one (D517 g), THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-12`
- Must not change: the code review and its judges (INV-10); the eval cases of today's method judge are never used to tune a body (D335).
- Each paid run waits for the go of the person who runs the session, by `.claude/rules/session-work.md`, section 3 (INV-12), and a go that a decider relays never stands for it.
- A failure that a run shows is fixed at its cause in the files of the phase-1 epic that owns them, and a changed agent body asks for a new wording-test record (E09-REQ-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-09 | The agent of each question, the text questions included | A wording-test record that the commit gate accepts | Skill test-agent-wording |
| E09-REQ-10 | A file changed after its record | A new record | Commit gate |
| E09-REQ-11 | Each A/B | No start before the go | Session record |
| E09-REQ-12 | Each A/B | Estimate before, measured cost after | Session record |

Verify: Done when the agent of each question has a wording-test record that the commit gate accepts, each record names its arms and its measured cost, and no file changed after its record.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, NFR3, NFR4
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-7, AD-18
- source — docs/records/decisions.md, D335, D495

## Notes

- Paid runs, each under the spending limits of the person who runs the session (INV-12): 1 wording-test A/B for each body, with its estimate stated before and its measured cost after.
- The commit gate did not ask for these records on the write branch (D495); the branch cannot land without them.
- A body that changes later needs a new record and, where it was graded, a new set of graded runs (E09-REQ-10, E09-REQ-19).
- Replanned: 2026-12-18 — the story stays for the smaller engine (D498, D501, D503 and D508 to D511); its text changes only where the requirements of its epic changed.
- Decision: 2026-12-23 — the tests also measure the cuts that story 11.3 made to hold each judge body in 500 words: in UP1 "however many" and the examples, in PF1 the result text, in IM2 the writers bullet and in IM1 the decision index.
- Decision: 2026-12-23 — the PF1 body no longer says that a fail needs 2 sentences that differ, and `scripts/results/AnswerChecks.mjs` still drops such a fail; the wording test reads that drop count, and the clause returns where the count shows a miss and the limit of words allows.
- Decision: 2026-12-23 — the extractor body trimmed by story 12.8 (D516 g) gets its first record here; the extractor never ran, so no measured baseline of an older body exists.
- Decision: 2026-12-24 — rewritten for the step engine (D519, D520) before any run of it.
- Decision: 2026-12-24 — a record names the agent file of its question (D519, E13-REQ-33). An arm is a copy of the checks folder with the changed question, and its agents are written by hand (E13-REQ-31). The tests of `which-kind-the-name-says` and `who-changes-it-without-the-owner` first look at the answers that lost their text in story 13.15.
- Decision: 2026-12-24 — D523: the extractor body is gone; the records are those of the question agents, the 6 text questions and `which-tests-contradict-it` included, and of the changed `who-changes-it-without-the-owner`.
- Decision: 2026-12-25 — by D521 (f): the questions of UP1 that this file names are replaced by the 5 questions that the epic step-engine lists in its notes; the text above stays as it was written.
- 2026-12-26: the runs of the measures of phase 2 serve as the wording-test records where the commit gate accepts them; a run of its own is paid only where the gate refuses.
- 2026-12-30 — Dropped: moved to epic-judges-become-small-questions/story 8.4, by D526 (a).
