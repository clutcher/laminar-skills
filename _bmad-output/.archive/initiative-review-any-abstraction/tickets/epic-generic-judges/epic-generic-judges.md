---
type: epic
title: "The generic judges review any abstraction"
parent: initiative-review-any-abstraction
covers: [CAP-3, CAP-4]
okrs: []
invariants: [INV-1, INV-2, INV-5, INV-6, INV-7, INV-8, INV-9, INV-10]
sources: [docs/records/decisions.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
refined: true
status: dropped
---

# The generic judges review any abstraction

## Description

Phase 1 rewrites the remaining judges for the smaller engine and writes only (D495). The judges UP1, IM1 and IM2 join PF1 of epic E01: each declares its check in its frontmatter, asks 1 fast question of recognition on 1 abstraction on Haiku at low effort and answers pass or fail (D498, D501, D511). The judges WM1 and CF1 leave the review of any abstraction with their records, eval lines and guide sections (D503). The stories 4.2, 4.3, 4.4, 4.6 and 4.8 of the first pass are replaced or void; the stories 4.9 to 4.13 write the new work.

## Outcome

The review holds 4 judges, PF1, UP1, IM1 and IM2, each with a short body, a declaration, held-out items and case files, and no trace of WM1 or CF1.

## Requirements

- **E03-REQ-01 — One question:** Each generic judge file shall declare 1 check whose question is the question of the book for its failure, in its key `laminarCheck`. *Replaced on 2026-12-24 by story 13.2 (D519).*
- **E03-REQ-02 — Declaration fields and own file:** Each judge file shall declare the `laminarCheck` fields of AD-7 and hold the check of 1 failure and id, named by its failure and id, so a check changes or moves to another model alone (D492, D501, D511). *Replaced on 2026-12-24 by story 13.2 (D519).*
- **E03-REQ-03 — Absence is no defect:** IF an abstraction does not make the `requires` expression of a check true, THEN the plan shall send it to no call of that check. *Replaced on 2026-12-24 by story 13.2 (D519).*
- **E03-REQ-04 — Whole only:** IF a check needs the whole, THEN its `requires` expression shall hold `!abstraction.partial`. *Replaced on 2026-12-24 by story 13.2 (D519).*
- **E03-REQ-05 — Failure only:** The body of each judge shall name no direction and no fix. *Replaced on 2026-12-24 by story 13.2 (D519).*
- **E03-REQ-06 — Model:** Each judge file shall set the model Haiku at low effort, and no judge shall move to a larger model before its own measure fails (D498). *Replaced on 2026-12-24 by story 13.2 (D519).*
- **E03-REQ-07 — Decision index:** The check IM1, Incomplete Mental Model with 1 decision stated in several places, shall read the abstractions with a `decision` of both trees as the decision index of an abstraction with a `decision`, 1 call for each such abstraction, and answer with the ids of the index that state the same decision. *Replaced on 2026-12-24 by story 13.2 (D519).*
- **E03-REQ-11 — Children of 1 parent:** The Unnamed Part Failure check UP1 shall run 1 call for each parent, with its children that are not removed, answer each child as `part` or `detail`, and fail exactly where at least 1 child is a detail. *Replaced on 2026-12-24 by story 13.2 (D519).*
- **E03-REQ-12 — Two parents:** No rule shall compare the naming dimension of 2 parents.
- **E03-REQ-13 — Held-out items:** Each judge shall have hand-written held-out items from its start, and no body shall be tuned on them.
- **E03-REQ-14 — Case files:** Each judge shall have case files that list its planted failures and its simple forms, written and not run.
- **E03-REQ-15 — Rules of form:** Each judge body shall follow the generic body form of AD-22 in the rules of form. *Replaced on 2026-12-24 by story 13.2 (D519).*
- **E03-REQ-16 — Several writers:** The check IM2, Incomplete Mental Model with 1 part that 2 or more named parts write, shall answer with the data and the ids of the writers and fail exactly where 2 or more ids stand in the list; a part that the document declares a shared contract is no finding, and the why never names a single owner as missing (D23, D493). *Replaced on 2026-12-24 by story 13.2 (D519).*
- **E03-REQ-17 — WM1 and CF1 removed:** The judge files, check records, eval case files and lines, guide sections and vocabulary rows of WM1 and CF1 shall be removed from the review of any abstraction, with no change to the code review (D503).
- **E03-REQ-18 — Why of a fail:** The why of a fail shall say what a reader meets, at most 25 words, and never how to change the source; a fix suggested in the why counts as a defect of the judge (D509). *Replaced on 2026-12-24 by story 13.2 (D519).*

## Story Coverage Matrix

| Story | Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **4.9** | The Unnamed Part Failure judge UP1 on Haiku | E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-11, E03-REQ-12, E03-REQ-15, E03-REQ-18 | INV-5, INV-6, INV-7, INV-8, INV-9 | none |
| **4.10** | The Incomplete Mental Model judge IM1 on Haiku | E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-07, E03-REQ-15, E03-REQ-18 | INV-5, INV-6, INV-7, INV-8, INV-9 | none |
| **4.11** | The Incomplete Mental Model judge IM2 on Haiku | E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-15, E03-REQ-16, E03-REQ-18 | INV-5, INV-6, INV-7, INV-8, INV-9 | none |
| **4.12** | The removal of the checks WM1 and CF1 from the review of any abstraction | E03-REQ-17 | INV-10 | none |
| **4.13** | The held-out items and the case files of the 4 judges in the new form | E03-REQ-13, E03-REQ-14 | INV-5, INV-7 | none |

## Done when

- Each story of this epic stands written, and each requirement above is read against its files; no wording test, run or fake run is part of this epic (D495).
- No file, record, eval line or guide section of WM1 or CF1 stands in the review of any abstraction, and the code review keeps its own rules on both (D503).
- The per-judge gate of FR12 and the flip gate are measured in epic E09, not here.

## Boundaries

- Non-goal: the code review and its judges stay unchanged (D474, INV-10), and the rules that the book limits to code stay out.
- Non-goal: any run of a judge, which stands in epic E09.
- Touch point: the check record, the match and the plan of E01; owner: epic-thin-slice.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices, E03
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-7, AD-8, AD-9, AD-18, AD-21, section Explicitly deferred decisions
- source — docs/records/decisions.md, D335, D426, D427, D431, D467, D474, D492, D495, D501, D511

## Notes

- Decision: 2026-12-17 — the epic is written in phase 1 (D495); the wording-test records, the A/B, the Haiku test and the graded runs are stories 10.3, 10.4, 10.6 and 10.8 of epic E09, so this epic lists no OKR.
- Decision: 2026-12-17 — D493 rules the needs, the unit, the procedure and the gate of each check, in the table of AD-8 and the section The checks of the first release of the architecture: PF1, IM1, IM2, WM1, CF1 and UP1. The builder of a judge story decides none of them.
- Decision: 2026-12-17 — D492 rules that each check has its own judge file, so no 2 checks of 1 failure share 1 body, and a check changes or moves to another model alone.
- Decision: 2026-12-17 — D510 rules that phase 1 writes all the judges, and that a judge stays in the first release only where it passes its per-case A/B after the verify stage and keeps 0 findings on simple forms and on invented names; a judge that fails leaves the release as a backlog ticket with its measured result. Only a failure of the Prediction Failure judge blocks the release, and epic E09 reads the gate.
- Decision: 2026-12-17 — D510 rules the bands of OKR-8 and OKR-9: stable result 2 of 3, 3 of 3, 3 of 3, and Haiku-ready held-out items, 1 judge, half the judges.
- Decision: 2026-12-18 — the smaller engine (D498, D501, D503 and D508 to D511): the stories 4.3 (WM1) and 4.4 (CF1) are void and dropped (D503); the stories 4.2 (IM), 4.6 (UP1) and 4.8 (held-out items) of the first pass are replaced by the stories 4.9 to 4.13 and dropped; the removal of the WM1 and CF1 files is story 4.12.
- Decision: 2026-12-18 — each judge declares `types`, `sends` and `requires` (D511); UP1 answers every child, not only the first detail, because a later fix step chooses between a rename and a split from the whole answer (architecture, The 4 checks of the first release).
- Assumption: the judge PF1 is written in epic E01 (story 7.23), so this epic writes the 3 other judges, the removal and the case files of all 4.
- Retired: E03-REQ-08 — Visible parts (WM1), retired by D503; the check WM1 leaves the review of any abstraction.
- Retired: E03-REQ-09 — Compression question (CF1), retired by D503; the check CF1 leaves the review of any abstraction.
- Retired: E03-REQ-10 — Compression gate, retired by D503; the gate `Minimum parts` only WM1 and CF1 used leaves with them (D492 no longer holds for this engine).
- Decision: 2026-12-24 — D519 and D520: the 4 judge files are replaced by 4 check files, question files and, by the changed D519, 1 generated agent for each question; E03-REQ-11 no longer holds in its belonging answer of `part` or `detail`, because UP1 compares the inner abstractions by 1 choice (D520). A requirement marked as replaced holds only as the record of what phase 1 wrote first.
- Decision: 2026-12-25 — by D522 (a): a decision that several places state with the same answer passes, also where the text names nobody who makes it. A second place alone is no failure of IM1 and no question to the writer.
- Decision: 2026-12-30 — dropped, because D519 replaces its judges with small questions, and epic step-engine built them. Story 4.12, the removal of WM1 and CF1, is done and stays.
