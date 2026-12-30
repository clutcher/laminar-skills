---
id: 13
type: story
title: "The new eval documents of Unnamed Part Failure"
parent: epic-step-engine
covers: [E13-REQ-23, E13-REQ-24, E13-REQ-25]
okrs: []
invariants: [INV-1, INV-2, INV-5, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [11]
refined: true
hitl: true
risk: high
---

# The new eval documents of Unnamed Part Failure

## Description

New fictional documents for UP1: several inner abstractions that are details of 1 unnamed part, clean twins, lone details and 1 checkout list of roles; some cases are blind. Written, not run. `R/` stands for `plugins/laminar/skills/abstraction-review/`, and `T/` for `.claude/skills/run-checklist/tests/`.

## Files

- plugins/laminar/evals/abstraction-review/<new case folders>/ with document.md, expected.md, held-out.md and expected-abstractions.md
- plugins/laminar/evals/abstraction-review/README.md

## Requirements

- **E13-REQ-23 — New UP1 documents:** New fictional eval documents shall hold UP1 failures in which several inner abstractions are details of 1 unnamed part, each with a clean twin, lone details with clean twins, and 1 checkout list of roles (a controller, a service and 2 repositories of different subjects) as an expected line (D518 c, D520).
- **E13-REQ-24 — Blind cases:** Some of these cases shall be written by an author who has not seen the question files, the check files, the design or the architecture, and the maintainer shall give the verdict on each list, pass or the details and their part, before any run.
- **E13-REQ-25 — Named details:** An expected UP1 line shall name its details and its missing part, and count only where the details are right; no line shall stand on a borderline pair such as 2 addresses (D520) or on an email after a cancel.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-5`, `INV-7`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D519 and D520; phase 1 writes only and runs nothing, so tests are written here and run in story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E13-REQ-23 | The files of this story | New UP1 documents holds | Read |
| E13-REQ-24 | The files of this story | Blind cases holds | Read |
| E13-REQ-25 | The files of this story | Named details holds | Read |

Verify: Read each case against its list and the verdict of the maintainer.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-step-engine/epic-step-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine
- design — .workspace/reports/2026-12-24-winston-step-engine.md, section 9
- source — docs/records/decisions.md, D518, D519, D520

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495, D519).
- The author of the blind cases gets the README of the suite, chapter 4 of the book, the ruling D504 and 1 shop per document, and never the judge folder, the workflows, the question files, the check files, the decisions D518 to D520, a report on the design, `judges/` or the tuned cases; its report names every file it read. It returns lists of inner abstractions and no verdict.
- The maintainer writes the verdicts; a borderline list is left out; a second agent turns the verdicts into lines; documents and lines are committed by the main session before the first paid UP1 call, and the record of the run names that commit.
- New cases go into new documents, because a new line in an old document moves the lines below it.
- Decision: 2026-12-24 — the author of the 2 blind documents saw messages of the session that started it, and no question file, design or guide text. The documents are blind to the question files and not to the rulings in these messages, and the record of the run that reads them says so.
- Decision: 2026-12-24 — the cases `solution-design-of-ceramics-shop-custom-mugs` and `arch-epic-of-wool-shop-yarn-boxes` are tuned cases and not blind, because the tuning of the question files reads their lines outside the held-out part. The 2 blind documents are other documents, not yet in the suite.
- 2026-12-24 — written in phase 1 (D495, D519, D520), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 11b63276.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Open: the 2 blind documents enter the suite after the verdicts of the maintainer.
- Open: the maintainer accepts a data model that lists the orders, the order lines and the customers, so a clean line on such a list goes into a new document before the first paid UP1 call.
- Open: proposed case, a failure, for a new document before the first paid UP1 call: a folder `src/workshops/` with `Workshop`, `Teacher` and `WorkshopService`; the details are `Workshop` and `Teacher`, and the missing part is the data of the business.
- Open: proposed case, clean, for a new document before the first paid UP1 call: a section `Services of the shop` with an API gateway, Catalog, Orders and Subscriptions; it rests on the ruling D521 (a) and gets the verdict of the maintainer.
- Open: proposed case, a failure, for a new document before the first paid UP1 call: a section `Components` with Order service, Stock service and Order database; the detail is the Order database, because it is a part of the Order service and so does not stand beside it (D522 c). Its clean twin has no database in the list: Order service and Stock service, with 1 more service. The case and its twin get the verdict of the maintainer.
- Decision: 2026-12-24 — each question stands only in its agent file, so the question files in the skill and the generator that this story names are gone (D519).
- 2026-12-30 — Open: the acceptance is not met until story 15.24, which was 10.1, and the graded runs of epic test-evaluate-fix for this story are clean. The full checklist ran clean on the released content of 0.80.3, but 15.24 is open and no clean graded run is recorded.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and story 15.24, which was 10.1.
