---
type: epic
title: "The design guide for any abstraction"
parent: initiative-review-any-abstraction
covers: [CAP-8]
okrs: []
invariants: [INV-1, INV-2, INV-7, INV-8]
sources: [docs/records/decisions.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
refined: true
status: done
---

# The design guide for any abstraction

## Description

The guide ships in the first release and is 13 files of design guidance inside the book: `SKILL.md`, and in `references/` the file `checks-of-the-review.md`, 7 files on any abstraction in `any-abstraction/` and 4 files on software alone in `software/` (D525). The general part serves a design of anything, the software files are read only for software, and the checks file holds what the review reports. The guide may ask more than the review and labels each such question, holds no rule narrower than the book and gives no naming rule for API or schema types beyond the book's sentences. The goal of the guide is the 1-round goal of the architect (OKR-10, D501, D510). The stories 2.4 to 2.8 wrote the first layout of the guide, and the stories 2.9 to 2.16 hold its redesign.

## Outcome

The architect can load only the file of the step at hand, write a document or a design of any abstraction with the questions of the guide, and fix what a self-check finds with the 2 principles of the book.

## Requirements

- **E07-REQ-01 — Core from the declarations:** The reference of the checks shall hold, for each check declared in a `laminarCheck` key, its failure, its question, its guide sentence and a self-check that the writer runs on the own work. *Replaced on 2026-12-24 by story 13.6 (D519).*
- **E07-REQ-02 — Self-check by failure:** Each item of a self-check shall be the question of 1 failure, called a failure question.
- **E07-REQ-03 — Principles:** The guide shall hold the 2 principles with their procedures in the words of the book, as the way to fix what a self-check finds.
- **E07-REQ-04 — Laminar rules only:** The guide shall hold only laminar rules, no rule narrower than the book and no check id that no judge declares.
- **E07-REQ-05 — Review's own:** A guide sentence that is the own procedure of the review shall be labelled as the own procedure of the review and never as a sentence of the book; the guide sentence of UP1 shall be a book sentence (D509).
- **E07-REQ-06 — Book sentence:** Each rule of the guide shall cite its book sentence, and each quote shall stand in the manuscript.
- **E07-REQ-07 — Equal sentence:** The guide sentence of a rule shall equal the `guide` sentence of its declaration. *Replaced on 2026-12-24 by story 13.6 (D519).*
- **E07-REQ-08 — Check of the checklist:** The rules check `guide-records` shall read the `laminarCheck` keys with the reader of the plan and report a declaration whose guide sentence is not in the guide, a check id in the guide that no judge declares, and a label that differs. *Replaced on 2026-12-24 by story 13.7 (D519).*
- **E07-REQ-09 — Core only:** The guide shall hold no topic slice in phase 1.
- **E07-REQ-10 — Fictional briefs:** The epic shall hold fictional briefs of a shop for the 1-round goal, at least 1 and 1 per architecture template for the Excellent band, and the rule that counts the fail results of the first and of the second review (OKR-10, D510).
- **E07-REQ-11 — 6 files:** The guide shall be 6 files in the skill folder: `SKILL.md` and the 5 references order of work, parts and names, decisions and data, types and boundaries, and the checks of the review, so the architect loads only the file of the step at hand (D509). *Replaced on 2026-12-26 by E07-REQ-32 and E07-REQ-36 (D525).*
- **E07-REQ-12 — Order of work:** The reference on the order of work shall give the order in which the writer meets the failure questions of the checks, and cover simplicity and flexibility only, with correctness and performance marked later (D509). *Replaced on 2026-12-26 by E07-REQ-32 and E07-REQ-36 (D525).*
- **E07-REQ-13 — Parts and names:** The reference on parts and names shall hold the failure questions of PF1 and UP1 with their book sentences, and give no naming rule for API or schema types beyond the book's sentences (D509). *Replaced on 2026-12-26 by E07-REQ-32 and E07-REQ-36 (D525).*
- **E07-REQ-14 — Decisions and data:** The reference on decisions and data shall hold the failure questions of IM1 and IM2 with their book sentences. *Replaced on 2026-12-26 by E07-REQ-32 and E07-REQ-36 (D525).*
- **E07-REQ-15 — Types and boundaries:** The reference on types and boundaries shall hold the 2 principles and the boundary name that decides the fix, in the words of the book, and no rule narrower than the book. *Replaced on 2026-12-26 by E07-REQ-32 and E07-REQ-36 (D525).*
- **E07-REQ-16 — No check of WM1 or CF1:** The guide shall hold no section and no check of WM1 or CF1 (D503). It holds the 2 questions of the book on them, each with the label `(not asked by the review)`, for the writer of a draft (D525 b).
- **E07-REQ-17 — Label:** The guide shall mark each question that the review does not ask with the label `(not asked by the review)` (D525 a, b).
- **E07-REQ-18 — No contradiction to the book:** The guide shall prescribe no layout, give the kinds of a type as examples, hold no rule on the status of a failed API answer, call a request for many items a choice with its cost, and label what a text must state for the review to read it (D525 c).
- **E07-REQ-19 — 1 home for a contract:** Where a contract stands in a file beside the document, the guide shall have the document name each operation, its purpose and the owner of its rules (D525 d).
- **E07-REQ-20 — Setup text:** The setup text for the architect agent shall claim nothing about headless runs.
- **E07-REQ-21 — Architecture:** AD-16 shall allow a marked question that the review does not ask and shall allow no rule narrower than the book (D525).
- **E07-REQ-22 — Any layout:** The check `guide-records` shall read every markdown file below the folder of the guide, at any depth, and shall accept any layout of them (D525 e).
- **E07-REQ-23 — No file name:** The check shall know no name of a reference file of the guide; when no file of the guide holds the section of a check of the review, it shall report a defect and shall not skip.
- **E07-REQ-24 — 1 section for each check:** The check shall require that the heading with the id of each check of the review stands exactly 1 time in the guide, and shall never count the question.
- **E07-REQ-25 — Dead pointer:** The check shall report a backticked pointer to a Markdown file that does not exist, and a numbered section, of a named guide file or of the pointing file, that has no `## <number>. ` heading; a section of anything else is not read.
- **E07-REQ-26 — Unlisted file:** The check shall report a markdown file of the guide that `SKILL.md` does not list.
- **E07-REQ-27 — New briefs:** The briefs of the baseline shall be new fictional shop briefs that shaped no text of the guide, written by an agent that reads neither the guide nor the earlier guide briefs (D525 h).
- **E07-REQ-28 — Planted gaps:** Each brief shall plant 5 gaps that no check of the review sees: a thing that exists under another word, a boolean that hides a category, a field of 1 state, a forbidden change of state and an answer that returns too much.
- **E07-REQ-29 — Key first:** A key of yes or no points, each with its book sentence, shall be fixed and read by the user before any run.
- **E07-REQ-30 — Runs:** The baseline shall hold 1 design for each of 2 briefs, written with no guide, and a judge that does not know the arm shall quote the text for each point. It ends after these 2 designs (D525 h).
- **E07-REQ-31 — Cost:** The story shall state the estimate before the go and the measured cost after the run, price the first 2 designs before the rest, and stop at 2 times the estimate.
- **E07-REQ-32 — General part:** `SKILL.md` and the 7 files in `references/any-abstraction/` shall hold the general part, and `SKILL.md` shall say which file of the guide is loaded for which work (D525 e). *Changed on 2026-12-27.*
- **E07-REQ-33 — Old to new:** Before any text moves, a table shall name the new home of each section of the present guide, or say that it goes and why. It covers the sections of a document (D426), flexibility, rules that look alike, events and the 2 principles.
- **E07-REQ-34 — Correctness and performance:** The general part shall ask a few questions of correctness and of performance for any abstraction, marked as an extension beyond software, and the 2 principles stay tied to simplicity (D525 f).
- **E07-REQ-35 — Label kept:** Every question of the new guide that the review does not ask shall carry the label of E07-REQ-17.
- **E07-REQ-36 — Files of the new layout:** The guide shall be the files of E07-REQ-32, the 4 files in `references/software/` and `references/checks-of-the-review.md`, with no rule set of its own for GraphQL (D525 e). *Changed on 2026-12-27.* They take the place of the files of E07-REQ-11 to E07-REQ-15.
- **E07-REQ-37 — Checks file only:** What the review reports and asks shall stand in the checks file only, and the other files shall hold directions for the writer.
- **E07-REQ-38 — Boolean:** The guide shall ask whether a boolean hides a category, as a question with the label of E07-REQ-17, with no rule and nothing on a boolean that says what happened (D525 g).
- **E07-REQ-39 — Single story:** A writer of a single story shall need only the files that its parts need, as `SKILL.md` lists them.
- **E07-REQ-40 — Same measure:** The comparison shall use the briefs, key, model, judge and number of runs of the baseline, and record each guide file that a writer opened. *Dropped on 2026-12-26 (D525 h, k).*
- **E07-REQ-41 — Pass:** The guide passes where it misses at most half of the points that the baseline missed, drops no want of a brief, is worse on no brief, and a single story opens at most 3 files of the guide. *Dropped on 2026-12-26 (D525 h, k).*
- **E07-REQ-42 — Trigger:** A trigger test shall show that the guide loads on a design task, at least 1 of them outside software, and stays unloaded on a review task and on a code change.
- **E07-REQ-43 — Guide and review together:** When the author rules on a list under a name, on several writers of the same data or on the different limits at the entry and inside, the guide and the checks of the review shall change in the same step.
- **E07-REQ-44 — Size:** The whole guide shall have no upper limit, and what counts is the text that 1 piece of work loads. *Changed on 2026-12-27.* A line goes only where the guide says it elsewhere, where it is a wording rule for the review, or where it gives no direction (D525 k).
- **E07-REQ-45 — No claim of an effect:** No text shall claim an effect of the guide on a design, because none is measured (D525 h).
- **E07-REQ-46 — Older value:** The guide shall hold no rule that a result shows the age of an older value, and shall ask whether a result looks right and is wrong. The checks file keeps the words of the check until Fail Fast changes (D525 l).

## Story Coverage Matrix

| Story | Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **2.4** | The guide skill and the references on the order of work and on parts and names | E07-REQ-03, E07-REQ-09, E07-REQ-11, E07-REQ-12, E07-REQ-13 | INV-1, INV-2, INV-7, INV-8 | none |
| **2.5** | The references on decisions and data and on types and boundaries | E07-REQ-14, E07-REQ-15 | INV-1, INV-2, INV-7, INV-8 | none |
| **2.6** | The reference of the checks of the review | E07-REQ-01, E07-REQ-02, E07-REQ-04, E07-REQ-05, E07-REQ-06, E07-REQ-07, E07-REQ-16 | INV-1, INV-2, INV-7, INV-8 | none |
| **2.7** | The rules check guide-records on the laminarCheck key | E07-REQ-08 | INV-7, INV-8 | none |
| **2.8** | The fictional briefs of the 1-round goal | E07-REQ-10 | INV-1, INV-2 | none |
| **2.9** | The guide contradicts no sentence of the book and marks what the review does not ask | E07-REQ-17, E07-REQ-18, E07-REQ-19, E07-REQ-20, E07-REQ-21 | INV-1, INV-2, INV-7, INV-8 | none |
| **2.10** | guide-records reads any layout of the guide | E07-REQ-22, E07-REQ-23, E07-REQ-24, E07-REQ-25, E07-REQ-26 | INV-7, INV-8 | none |
| **2.11** | A baseline: designs written without the guide | E07-REQ-27, E07-REQ-28, E07-REQ-29, E07-REQ-30, E07-REQ-31 | INV-1, INV-2 | none |
| **2.12** | The general part of the new layout of the guide | E07-REQ-32, E07-REQ-33, E07-REQ-34, E07-REQ-35 | INV-1, INV-2, INV-7, INV-8 | none |
| **2.13** | The software files and the checks file of the new layout | E07-REQ-36, E07-REQ-37, E07-REQ-38, E07-REQ-39, E07-REQ-44, E07-REQ-45, E07-REQ-46 | INV-1, INV-2, INV-7, INV-8 | none |
| **2.14** (dropped) | The new layout measured against the baseline | E07-REQ-40, E07-REQ-41 | INV-1, INV-2 | none |
| **2.15** | The guide starts when it should | E07-REQ-42 | none | none |
| **2.16** | The rulings on list names, several writers and limits, in the guide and the review at once | E07-REQ-43 | INV-7, INV-8 | none |

## Done when

- Each story of this epic stands written, and each requirement above is read against its files; no A/B, brief run or checklist is part of this epic (D495).
- The guide holds no section on WM1 or CF1, and only the 2 labelled questions of the writer on them (D525), no rule narrower than the book and no sentence of the review's own presented as the book's.
- The 1-round goal on fictional briefs is run in epic E09, story 10.19, and blocks the first release at its Passable band (D510).

## Boundaries

- Non-goal: the code review and its judges stay unchanged (D474), and the rules that the book limits to code stay out.
- Non-goal: a topic slice, which is written only where the A/B shows that the core misses a planted failure of that topic (AD-16).
- Touch point: the check records of the generic judges; owner: epic-thin-slice and epic-generic-judges.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices, E07
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-7, AD-16, AD-19
- source — docs/records/decisions.md, D426, D432, D474, D495

## Notes

- Decision: 2026-12-17 — the A/B of the guide is a run, so story 2.3 writes only the brief and the arms, and the run is story 10.11 (D495).
- Decision: 2026-12-17 — D493 rules the layout of the core, the form of the self-check and the check `guide-records` (AD-16), and D509 rules that the first release ships the core only; the builder decides none of them.
- Decision: 2026-12-17 — D510 rules the band of OKR-10: fewer findings with the guide is the release gate, at least 30% fewer is Good and at least 50% fewer is Excellent; the A/B of story 10.11 reads it.
- Closed: 2026-12-24 — the question whether the guide is short enough to help the writer (OQ-6) is read by the 1-round goal of story 10.19 (D510), because the A/B of the guide is dropped and the guide ships (D501).
- Decision: 2026-12-18 — the smaller engine (D498, D501, D503 and D508 to D511): the guide is 6 files (D509); the stories 2.1 (1 file, AD-16 of the first pass) and 2.3 (the 2 arms of the A/B) are replaced by the stories 2.4 to 2.8 and dropped; the A/B of the guide in epic E09 (story 10.11) is dropped with them, because the guide ships (D501) and is measured by the 1-round goal (D510).
- Decision: 2026-12-18 — the guide is written by hand from the declarations and checked by the rules check `guide-records`; a guide generated by script is rejected (AD-16).
- Decision: 2026-12-24 — D519 and D520: the guide holds the first line of each question file in place of the question and guide sentence of a `laminarCheck` key. A requirement marked as replaced holds only as the record of what phase 1 wrote first.
- Decision: 2026-12-26 — D525: the stories 2.9 to 2.16 hold the redesign of the guide. The order was story 2.10, the baseline (2.11), the new layout (2.12 and 2.13) and then the comparison (2.14), and the next decision replaces it.
- Decision: 2026-12-26 — D525 (h), (k) and (l): the 6 files are built with no test before them. The baseline (2.11) ended after 2 designs, which missed 0 of 10 planted details, and the comparison (2.14) does not run. The size is 10,000 to 20,000 tokens in place of a word limit for each file and of at most 3 opened files. Story 2.16 keeps 3 rulings. The trigger test (2.15) stays, as a paid run that waits for the own go of the user.
- Dropped: E07-REQ-40, E07-REQ-41 — with story 2.14, because neither test can decide on the guide (D525 h).
- Dropped: E07-REQ-08 — with story 2.7; story 13.7 holds the check.
- Dropped: 2026-12-26 — story 2.14: a design with no guide missed 0 of 10 planted details, and blind readers found 0 of 6 known weaknesses, so a comparison cannot show a gain (D525 h).
- 2026-12-30 — closed by D526 (b): the guide is released with 0.80.3, which is its proof. The 3 open rulings are story 9.8, the goal on fictional briefs is story 9.1, and the trigger test is backlog 270.
