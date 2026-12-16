---
type: epic
title: "Thin slice: Prediction Failure end to end"
parent: initiative-review-any-abstraction
covers: [CAP-1, CAP-2, CAP-3, CAP-4, CAP-5]
okrs: [OKR-1, OKR-2, OKR-3, OKR-6, OKR-7, OKR-12]
invariants: [INV-1, INV-2, INV-3, INV-4, INV-5, INV-6, INV-7, INV-8, INV-9, INV-10, INV-12]
sources: [docs/records/decisions.md, _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
refined: true
---

# Thin slice: Prediction Failure end to end

## Description

E01 of the PRD. The first buildable unit is 1 check end to end, so the extraction and the invented names are measured with 1 judge before 5 judges multiply the cost. It builds, in this order: the vocabulary rows, the eval documents, the Abstraction item, the rules of form with the check record and the Prediction Failure judge, the judge match and the cost plan, the judge workflow, the merge, the generic refuter and verifier, the render, the document grader, the document extractor with the thin coverage report, the graded runs, the sort of today's code rules into 3 layers, and the migration test. The architecture lists 12 stories in this order; the vocabulary story and the sort story are added to it, and the 2 stories of the earlier map that the architecture folds into others are dropped.

## Outcome

The maintainer runs graded reviews of the fictional eval documents that keep the planted Prediction Failures, keep nothing on the simple forms and nothing on an invented name, list every stated part in a coverage report, and record their measured cost per stage.

## Requirements

- **E01-REQ-01 — Eval documents:** The eval documents shall be fictional shop documents in the templates of the architect of BMad, at least 1 per template, with planted Prediction Failures, the forms the book calls simple and a held-out part that no tuning reads.
- **E01-REQ-02 — Item form:** Each items file shall hold the Abstraction items of the design tree and of the document tree, each with its name, kind, boundary, contents, parent, users, stated limits, change mark, partial mark and source places.
- **E01-REQ-03 — Quoted text:** IF a name, boundary or limit of an item does not stand word for word in its cited lines, THEN the items check shall refuse it with its reason.
- **E01-REQ-04 — Stable item id:** WHEN 1 document is read twice, the item id of each part shall be the same in both runs.
- **E01-REQ-05 — Rules of form:** The rules of form of agent bodies and their checks shall cover the folder of the generic judges, with generic wording of the required headings.
- **E01-REQ-06 — Check record:** The record of each check shall stand as data lines in the judge body, and a script shall read its id, needed inputs, unit, kinds and question from there.
- **E01-REQ-07 — Match by inputs:** WHEN the plan runs, it shall send each check only the items that give its declared inputs, with no map of kinds to judges.
- **E01-REQ-08 (INV-9) — Absence is no defect:** IF an item lacks an input that a check declares, THEN the plan shall send that item to no call of that check.
- **E01-REQ-09 — Cost plan:** The cost plan shall count the extract, judge, refute and verify stages, and shall say filtered only where a filter was passed.
- **E01-REQ-10 — Judge workflow:** IF a judge return holds a key outside its schema, THEN the judge workflow shall refuse the return.
- **E01-REQ-11 — Merge:** IF the quoted text of a possible finding does not stand in the source at its place, THEN the merge shall drop it with its reason.
- **E01-REQ-12 — No fix in a claim:** IF the claim of a possible finding proposes a fix, THEN the generic verifier shall lower or reject it.
- **E01-REQ-13 (INV-5, INV-6) — Findings file:** The findings file shall name for each finding its failure, item, place, check id and claim, and shall hold no field for a fix.
- **E01-REQ-14 — Grader:** The grader shall report each expected line of an eval document as kept or missed and each forbidden line as hit or clear, by item id and place.
- **E01-REQ-15 (INV-3, INV-4) — No invented owner or name:** IF the source states no owner for a rule, THEN the extractor shall keep the rule as its own item under each section that states it.
- **E01-REQ-16 — Coverage by script:** The coverage report shall list each stated part as entered, left out with a reason, left out with no reason, or dropped by the quoted-name check, derived by script.
- **E01-REQ-17 — Layers of today's rules:** Each rule of today's code judges shall be sorted into the laminar layer or the code-convention layer with its book sentence.
- **E01-REQ-18 (OKR-1, OKR-2, OKR-3, OKR-6, OKR-7) — Graded runs:** WHEN 3 graded runs of the eval documents finish, at least 2 shall keep the planted Prediction Failures after the verify stage with 0 findings on the simple forms and 0 on an invented name.
- **E01-REQ-19 (OKR-12) — Migration test:** WHEN the migration test runs, it shall record the share of the expected Prediction Failure lines of laminar-layer rules that the generic judge finds, each miss with the input it lacked.
- **E01-REQ-20 — Vocabulary first:** Each new word of the generic review shall have its row in the vocabulary before any shipped file uses it.
- **E01-REQ-21 (INV-12) — Spend:** Each paid run shall wait for the go of the person who runs the session.

## Done when

- At least 2 of 3 graded runs on the eval documents keep the planted Prediction Failures after the verify stage, with 0 findings on the simple forms and 0 findings on an invented name, and the held-out part of the eval documents is read only by these runs and never by tuning (D467).
- The coverage report of each document lists every stated part as entered or left out with a reason, and the measured cost of each run stands per stage against the trial numbers.
- The migration test records the share of the expected Prediction Failure findings of laminar-layer rules of today's method judge cases that the generic judge finds on code-kind items, and the eval cases of today's method judge are never used to tune the generic judge.

## Boundaries

- Non-goal: the code review and its judges stay unchanged (D429, INV-10); the engine stands beside the code review (AD-1, D474).
- Non-goal: the 4 other judges, the full part forms of the extractor, the guide and the hook.
- Touch point: the 2 file helpers of the code review that the engine imports by relative path, read only; owner: the code review. The 3 price rows are copied, never imported (D470).

## References

- parent — _bmad-output/initiative-review-any-abstraction/initiative-review-any-abstraction.md
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices, E01
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The thin slice E01
- source — docs/records/decisions.md, D426, D429, D432, D433, D436, D437, D462 to D476

## Notes

- Decision: 2026-12-10 — the epic is the cut of the PRD map E01, and it draws its stories from the earlier epics abstraction-model, generic-judges (the Prediction Failure judge and the run) and eval-documents.
- Decision: 2026-12-16 — the stories follow the 12 stories of the architecture in its build order, with the vocabulary story added first and the sort story (D464) added before the migration test. The earlier story of the Prediction Failure judge is folded into the story of the rules of form and the check record, and the earlier story of the thin coverage report is folded into the extractor story, so each is dropped with a Dropped line.
- Decision: 2026-12-16 — the gate of E01 is at least 2 of 3 graded runs, ruled by D476; the held-out part of the eval documents (D467) is read by the graded runs and by no tuning.
- Decision: 2026-12-16 — the eval cases of today's method judge are never used to tune the generic judge; they stay held out for the judge split (D335, D464).
- Decision: 2026-12-16 — the rulings D462 to D476 hold: check ids (D462), the needs of the Prediction Failure check (D463), 3 layers of rules (D464), narrowing only (D465), rules of form for generic bodies (D466), eval documents in the architect templates (D467), the data lines in the judge body and the model set by the plan (D470), no screen, verifier on Opus, no fix field and coverage by script (D471), the Workflow tool as a thin layer (D472), the skill names (D473) the new engine (D474), the 5 settled disagreements (D475), and the gate of 2 of 3 graded runs and the builder's forms (D476).
- Assumption: the paid runs of the epic, about $25 to $40 by the architecture, each need the go of the person who runs the session (INV-12); every story names its paid runs, and no story starts a paid run on its own.
- Assumption: the exact form of the data lines of the check record (AD-7), of the narrowing line (AD-13) and of the item fields and kind list beyond the ruled parts (AD-2, AD-3, AD-4) is a detail that the builder of its story fixes within D470 and D465 and writes into the story, never into the decisions record (D476).
- Open question: the bands of the OKRs (OQ-13) and the compare of plan estimates with measured cost (OQ-14), for the maintainer; the graded runs record the numbers that these bands are read against.
- Open question: the item kinds system, operation, rule, document, module, interface and event already have rows or senses in the vocabulary; the vocabulary story fixes the compound form of each, by `.claude/rules/prose.md`, section 5.
- Open for the maintainer: the architecture lists AD-2, AD-3 (apart from the place of a rule with no owner), AD-4 (apart from its example), AD-6, AD-8 (apart from the needs of P1), AD-11, AD-15 and the form lines of AD-14 as PROPOSED; E01 builds on them as proposed, and the rulings go into the decisions record in the turn they are given.
