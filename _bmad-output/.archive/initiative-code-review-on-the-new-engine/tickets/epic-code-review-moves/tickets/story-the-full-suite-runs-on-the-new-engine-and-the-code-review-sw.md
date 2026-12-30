---
id: 3
type: story
title: "The full suite runs on the new engine and the code review switches to it"
parent: epic-code-review-moves
covers: [E02-REQ-06, E02-REQ-07, E02-REQ-08]
invariants: [INV-3]
after: [21]
refined: false
hitl: true
risk: high
---

# The full suite runs on the new engine and the code review switches to it

## Description

The proof of the pass costs nothing and shows equal messages, but no present judge has run on the new engine as a whole. After the smoke run the full code eval suite runs 1 time, and then the code review switches 1 time for all judges together, by the landing of the branch.

## Requirements

- **E02-REQ-06 — Full suite once:** WHEN the cases of the smoke run are read, the full code eval suite shall run 1 time on the new engine.
- **E02-REQ-07 — New miss:** IF a case newly fails, THEN it shall run 3 more times on both engines, and only a case that fails more often on the new engine shall stop the switch.
- **E02-REQ-08 — 1 switch:** WHEN the suite stops nothing, the code review shall switch to the new engine 1 time for all judges together.
- **REQ-01 — Cost:** The session shall state the estimate before the run, about $54 for the full suite, get the go of the person who runs the session and record the measured cost.
- **REQ-02 — Stopped switch:** IF a case stops the switch, THEN the code review shall stay on its present path, with the branch not landed, until the cause is fixed.
- **REQ-03 — Converter:** WHEN the code review has switched, and 1 suite, the 12 document runs and the 308 code runs are stored in the new form, the builder shall remove the converter of the stored runs.

## Invariants & Boundaries

- Binding invariants: `INV-3` (Paid runs within limits)
- Must not change: an eval line or a grader.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-06 | The runs | Results with estimate, go and measured cost | Read of the reports |
| E02-REQ-07, REQ-02 | Each newly failing case | 3 more runs on each side and a verdict | Read |
| E02-REQ-08 | A review with no option | It runs on the new engine | Session record and script test |
| REQ-03 | The setup after the switch | No converter, and the comparison commands read the new suite | Search and script test |
| REQ-01 | Each paid run | Estimate, go and measured cost | Session record |

Verify: Done when the suite result stands with estimate, go and measured cost, no case fails more often on the new engine, and a review with no option runs on the new engine.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md, section Requirements
- source — docs/records/decisions.md, D524 (zz)

## Notes

- This full run also serves the comparison of both engines that backlog 209 holds from story 10.45 of the initiative review any abstraction, so the suite is paid 1 time.
- Decision: 2026-12-28 — the full suite runs only after the last fix of stories 11 and 10 of this epic and the smoke run of story 21 (D524 (zz)). E02-REQ-05 moved to that story. REQ-04, the end of the present path, is gone, because the branch holds no present path (D524 (zz)).
- 2026-12-29: the suite ran at commit 2a52645b: 434 of 476 cases pass, against 438 before. The question rule of D524 (ddd) then fixed 6 cases, so about 440 pass, expected and not measured on the whole suite. Estimate about $60; the suite cost $61.83 and the repeats after the rule $5.69, $67.52 together.
- 2026-12-29: a review with no option runs on the new engine: the local branch `write/review-any-abstraction` took it, after the review of the maintainer and the suite. It is not pushed, and the plugin stays 0.80.2.
- 2026-12-29: decision of the maintainer: the bar is met on the count and not on 1 forbidden line, the one on `QuoteDrafting#draftPickupSlots` of `pickup-slots-matched-by-position-inside-one-method`, raised in 3 of 4 runs, and the code review switches with it open.
- 2026-12-29: left open. Not met: `no case fails more often on the new engine`. 5 cases passed before and fail now, and they were not run 3 more times on both engines as E02-REQ-07 asks. Not met: REQ-03, the converter of the stored runs still stands in `.claude/skills/run-eval/scripts/version-5/`. The 36 failing cases are story 3.12 of epic stable-eval-suite.
- 2026-12-30: left open. Missing: the 2 conditions of the note of 2026-12-29 still stand: the newly failing cases did not run 3 more times on both engines, and the converter of the stored runs still stands in `.claude/skills/run-eval/scripts/version-5/`. A review with no option runs on the new engine on public `main` since release 0.80.3.
- 2026-12-30 — done by D526 (b): released with 0.80.3. What is still open moved to epic-judges-become-small-questions/story 8.2.
