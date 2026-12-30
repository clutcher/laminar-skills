---
id: 17
type: story
title: "The 3 runs of the checks on the frozen files and the fix of each question"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-13, E09-REQ-14, E09-REQ-15, E09-REQ-18, E09-REQ-19, E09-REQ-20, E09-REQ-21, E09-REQ-22, E09-REQ-23, E09-REQ-36, E09-REQ-48, E09-REQ-52, E09-REQ-104]
okrs: [OKR-1, OKR-2, OKR-3, OKR-4, OKR-5, OKR-8]
invariants: [INV-5, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [2, 16, 24, 48, 49, 51, "15.19"]
refined: true
hitl: true
risk: high
---

# The 3 runs of the checks on the frozen files and the fix of each question

## Description

The checks of the 3 failures, in the setup that story 10.24 chose, run 3 times on every eval document on the frozen abstractions files of version 4, held-out parts included, each repetition in its own run folder and as a fresh headless session. The grade reads the results: the planted failures found, the findings on simple forms and invented names, the details of each line on a part with no name, the coverage, the plan outside software and the flips. The new documents of story 10.51 are reported apart from the old ones.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, also where the local limits allow it without one (D517 g), THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-13 — Planted failures found (OKR-1):** WHEN 3 runs of the checks of the first release on the frozen abstractions files finish, each run shall give a finding on at least 70 percent (Passable), 85 percent (Good) or 95 percent (Excellent) of the planted failures, a check that is not judged counting as missed (D501, D510, D519).
- **E09-REQ-14 — Simple forms pass (OKR-2):** WHEN a graded run finishes, it shall hold 0 fail results on the forms the book calls simple.
- **E09-REQ-15 — Invented names (OKR-3):** WHEN a graded run finishes, it shall hold 0 findings that name a part, owner or body the source does not state, with each finding checked against its source lines; the name of a missing part in a UP1 finding is the 1 exception.
- **E09-REQ-18 — Held-out part:** The graded runs shall read the held-out part of the eval documents, and no tuning shall read it.
- **E09-REQ-19 — Tuning needs new records:** IF a question, a check file or an agent body changes after a graded run, THEN a new wording-test record where one is owed and a new set of runs shall follow.
- **E09-REQ-20 — Coverage (OKR-4):** WHEN the full set of eval documents is extracted, the coverage report of each shall list 100% of its stated parts with a status, and each place that was not read with its reason (D523).
- **E09-REQ-21 — Plan outside software (OKR-5):** WHEN the plan outside software is graded on the raw results, the review shall find at least half of its planted failures (Passable), all (Good) or all in 3 of 3 runs (Excellent), each with 0 fails on its simple forms; this band has no release gate, and where it misses Passable the release claims no reach beyond software and a backlog ticket records the result (D510).
- **E09-REQ-22 — Table name:** The builder shall record whether table abstractions pay, read on the planted table-name failure (D503).
- **E09-REQ-23 — 0 flips (OKR-8):** WHEN the flip measure runs on the 3 runs of the whole eval suite, held-out parts included, each in its own run folder, each check shall show 0 flips on its results, a pair judged in 1 run and not judged in another counting as a flip, and the flips of each step on its closed fields shall be listed.
- **E09-REQ-36 — Per-check gate:** A check that misses the release number of E09-REQ-104 shall first get, after the verdict of E09-REQ-52, 1 rewording or split of its question or a change of its flow, on Haiku, and then leave release 1 as a backlog ticket with its measured result (D524 v, w).
- **E09-REQ-48 — No conversation behind a paid run:** Each paid eval run shall start as a fresh headless session in a new empty folder outside every git working tree, whose path names neither the plugin nor the case, with no MCP server, with the run folder added by `--add-dir`, and with a prompt that holds only the run folder and the steps, never an expected line, a verdict or the name of a case; a return from another session counts for nothing (D518 d).
- **E09-REQ-52 — The verdict before the wording:** WHEN a run gives a `fail` result on a line that calls an abstraction simple, no question, check file or setup shall change because of that line before its verdict; the session rules the verdict with an independent critic, a verdict that asks a rule narrower than the book goes to the book's author, and where the verdict is failure, the line becomes an expected line and the results are graded again at no model cost (D521 e).
- **E09-REQ-104 — Release number (D524 w):** A check shall stay in release 1 only where at least 60 percent of the planted failures are found on documents that no round has read, at least half of its findings on real design documents are useful or arguable, and at most 2 for each document are wrong; changed answers between runs shall be reported and shall block nothing.

## Invariants & Boundaries

- Binding invariants: `INV-5`, `INV-12`
- Fixed by a ruling: no verify stage, so the results of the script are read; a check is stable only with 0 flips over 3 runs on the whole suite (D501); only PF1 blocks the release (D510).
- Estimate before the run: `plan` prints the calls and dollars of every stage, about $0.04 to $0.07 for a document of 27 abstractions and $0.22 to $0.41 for a large one, unmeasured and with the typical figure not counted again after D521, plus extraction and the session; the go of the person who runs the session comes first (D510).
- Fixed by the architecture, section The step engine: the grade, the flips per check and per step, and the stage costs from the call labels.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-13 | 3 graded runs | At least 70 percent of the planted failures give a finding in each run, with 0 findings on simple forms and 0 on invented names | Grade of the skill run-eval, output read |
| E09-REQ-23 | The 3 results files of each document | 0 flips for each judge kept | flip-measure.mjs, output read |
| E09-REQ-52 | A `fail` on a line that calls an abstraction simple | The verdict of the maintainer recorded before any fix | Record read |
| E09-REQ-36 | A check that missed | The question is reworded or split, then the check leaves into a backlog ticket with its measured result | Records read |
| E09-REQ-21 | The plan outside software | At least half of the planted failures found | Grade, read |
| E11-REQ-07 | The stored results of the 3 runs | No sentence of a judge in a `why` uses `parent`, `child`, `children` or `named part` | Stored results read, at no model cost |
| E09-REQ-104 | Each check on unread documents and on real documents | The 3 numbers of each check, and whether it stays; changed answers reported | Grade, read |

Verify: Done when the 3 runs are read with their estimate, go and measured cost, the transcript check passes on each, each OKR figure is recorded, each check kept has 0 flips, each check that failed has its fix or its backlog ticket, and the old words that a judge wrote into `why` are counted (E11-REQ-07).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-11, AD-18, AD-24
- source — docs/records/decisions.md, D498, D501, D509, D510

## Notes

- Paid runs: yes, about $3 to $8 by the cost model; the go of the person who runs the session first.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): starts after the maintainer's review of phase 1 (D495) and, for a paid run, after the go of the person who runs the session (INV-12).
- Decision: 2026-12-23 — the frozen files hold the tree of the section (D516 a), so UP1 reaches the headings and makes more judge calls than the estimate of this story counts: build the estimate from the cost plan of the run. No simple form of IM2 rests on a shared contract of its writers, because such a text names no owner (D522).
- Decision: 2026-12-23 — UP1 is asked on more abstractions now that sections hold what they state, so the estimate above is built again before the run.
- Decision: 2026-12-24 — rewritten for the step engine (D519, D520) before any run of it.
- Decision: 2026-12-24 — the weakest UP1 line is the delivery list of the wool shop. Known gap for the maintainer: a list in which every member is a detail of a different unnamed part passes.
- Decision: 2026-12-24 — D523: the frozen files are of version 4, and E09-REQ-20 reads the statuses of section 7.2 of the extraction.
- Measured: 2026-12-25 — 3 full runs of version 8 on 18 documents, open lines only: 42, 47 and 48 of 61 planted lines found (69, 77 and 79 percent; OKR-1 needs 70 in each run), 5, 4 and 0 clean lines hit (OKR-2 needs 0), and results that are not the same in all 3 runs: PF1 56 of 91, UP1 34 of 52, IM1 36 of 59, IM2 18 of 25 (OKR-8 needs 0). Cost $5.73. Source: .workspace/reports/2026-12-25-third-full-review.md.
- Status: 2026-12-25 — open: the runs read each document fresh and not a frozen file (story 10.16), and no check meets its gate. The fixes on Haiku go on: the new IM1 keeps 20 of 21 planted lines and cuts changing results from 39 to 17, and it is not committed; PF2 stands in a copy; UP1 is in a round. The final 3 runs come after them and also read the documents of story 10.51.
- Decision: 2026-12-25 — by D521 (m), this story comes in the documents stage, after the code cases (story 10.31) and the generic lists (story 10.42). The questions of UP1 that ran before are replaced by those of story 15.4, and the check PF2 of D521 (g) counts as 1 of the checks.
- Decision: 2026-12-25 — by D524 (a), the lines name the failure, so UP1, PF1, IM1 and IM2 in this story mean the checks of today.
- Open question: the goal of the release (OQ-23 of the PRD). No measured form reaches the 0 flips of D501 and D510, and the maintainer is not sure of that goal. Until a ruling the requirements above stay as they are written, and the numbers are recorded beside them.
- Decision: 2026-12-25 — D524 (k) and D523 (k) settle the question on what a name is: it is asked 1 time (story 15.2).
- Decision: 2026-12-25 — the runs cover the 4 checks that D524 (o) adds (stories 15.11 to 15.14) beside the checks named above. The checks are named as PF/misleadingName (D524 n), so a gate that names PF1 means `PF/misleadingName`. The planted misleading names are measured again here after story 10.52.
- 2026-12-26: this paid step falls under the 1 limit of $25 for release 1 (E09-REQ-106) and needs no go of its own; it states its estimate before and its cost after.
- 2026-12-26: OQ-23 is ruled by D524 (w), so the release number no longer blocks this story.
- 2026-12-28, measured on the small evals of epic engine-is-ready (1 run of the 12 documents against the stored runs of 2026-12-26): the answers to equal questions change between runs, 696 of 1,933 in their text, enough to change a finding. 78 findings against 105; on the 11 documents with the same scope, 27 results went from a finding to a pass and 13 the other way, and in 19 of the 27 the question had the same hash.
- 2026-12-30 — Dropped: moved to epic-most-findings-of-a-document-are-right/story 7.10, by D526 (a).
