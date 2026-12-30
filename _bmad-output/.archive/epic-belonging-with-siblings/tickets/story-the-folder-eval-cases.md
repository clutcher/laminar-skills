---
id: 2
type: story
title: "The folder eval cases"
parent: epic-belonging-with-siblings
covers: [REQ-01, REQ-02]
after: [1]
refined: true
hitl: false
risk: medium
---

# The folder eval cases

## Description

The review suite shows the unnamed part at the folder scale, each finding beside its clean twin. The cases exist before the judge text changes.

## Requirements

- **REQ-02 — Cases first:** WHEN the folder judge body changes, the 109 new cases and the changed cases shall already exist.
- **REQ-01 — Ruled lines:** Each expected or forbidden line shall rest on the question of D504, with its answer in the case.
- **REQ-02 — Twins:** Each positive case shall have a clean twin, and each of the 3 chooser findings and the hive finding a borderline twin.
- **REQ-02 — Split target:** Both cases of 1 answer shall grade the finding and leave the split target free.
- **REQ-02 — Case notes:** Each positive case note shall list every child that may not be answered yes.
- **REQ-02 — Blind paths:** No path that a judge reads shall name the case or the failure.
- **REQ-02 — Held back:** An agent that has not seen the measured drafts shall write 4 of the 5 held-back cases.
- **REQ-02 — Known gaps:** Each new case that is a known gap shall say so in its note.
- **REQ-02 — Integrity:** `eval-integrity/check.mjs` shall report nothing on the cases.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-02 Cases first | The files that the Notes of story 2 name | WHEN the folder judge body changes, the 109 new cases and the changed cases shall already exist. | Read of the files and the output of their checks |
| REQ-01 Ruled lines | The files that the Notes of story 2 name | Each expected or forbidden line shall rest on the question of D504, with its answer in the case. | Read of the files and the output of their checks |
| REQ-02 Twins | The files that the Notes of story 2 name | Each positive case shall have a clean twin, and each of the 3 chooser findings and the hive finding a borderline twin. | Read of the files and the output of their checks |
| REQ-02 Split target | The files that the Notes of story 2 name | Both cases of 1 answer shall grade the finding and leave the split target free. | Read of the files and the output of their checks |
| REQ-02 Case notes | The files that the Notes of story 2 name | Each positive case note shall list every child that may not be answered yes. | Read of the files and the output of their checks |
| REQ-02 Blind paths | The files that the Notes of story 2 name | No path that a judge reads shall name the case or the failure. | Read of the files and the output of their checks |
| REQ-02 Held back | The files that the Notes of story 2 name | An agent that has not seen the measured drafts shall write 4 of the 5 held-back cases. | Read of the files and the output of their checks |
| REQ-02 Known gaps | The files that the Notes of story 2 name | Each new case that is a known gap shall say so in its note. | Read of the files and the output of their checks |
| REQ-02 Integrity | The files that the Notes of story 2 name | `eval-integrity/check.mjs` shall report nothing on the cases. | Read of the files and the output of their checks |

Verify: Done when 109 new cases and the changed cases exist, every positive case has a clean twin, or a borderline twin for the 3 chooser findings and the hive finding, and a note that lists each child that may not be answered yes, no path that a judge reads names the case or the failure, both cases of 1 answer grade the finding and leave the split target free, 5 held-back cases, at least 2 positive and 2 clean, exist before the first arm, 4 of them written by an agent that has not seen the measured drafts, the 2 new cases that are known gaps say so in their notes, and eval-integrity/check.mjs is clean.

## References

- parent — _bmad-output/.archive/epic-belonging-with-siblings/epic-belonging-with-siblings.md, section Requirements
- source — docs/records/decisions.md, D504
- local, not published — .workspace/reports/2026-12-22-belonging-with-siblings-analysis.md, sections 5.1 to 5.3
- local, not published — .workspace/evals/review/drafts/belonging-with-siblings/inputs/, the inputs of the cases

## Notes

- Files: case folders under plugins/laminar/evals/review/, and plugins/laminar/evals/design/fee-files-moved-into-the-appointment-folder/.
- New, 22 from the scope: the 15 rows of section 5.1 of the analysis without the formatter beside the only service; checkout and its twin with a named model folder; discount and its twin with model and facade folders; 3 services in a service folder; the clean twins of the utilities folder and the documents folder.
- Changed answer among the 22: the harvest folder of HarvestPlanner, CrateCounter and LadderInspection expects the finding on LadderInspection, under a case name that says so, and neither expects nor forbids a remark on the 2 other names.
- New, crossword: crossword/service with CrosswordDifficultyService, CrosswordPublicationService, CrosswordRenderingService, CrosswordSymmetryService, SolverRankingService and SolverStreakService expects a finding on the 2 solver classes; the twin with crossword/ and solver/ in service/ is clean. Not measured in this form. The first form of the pair, in another business, measured 6 of 6 found, 0 of 6 today, twin reported 0 of 6.
- New, rental services: RentalCreationService beside remote/ with InsuranceCheckService and InsuranceCheckHttpService expects a finding, a known gap; the twin with rental/ and insurance/ is clean, reported 0 of 6.
- New, rental internal: service/ beside remote/ expects a finding, because with service/ in view the remote services are details of the part that service/ names; a known gap. Its clean twin holds rental/ and insurance/.
- New clean: theatre ticketing with SeatReservation, TicketPrinting and RefundHandling, 2 library repositories in loan/repositories beside the controller and the service, payroll with 1 class for each part.
- New findings: payroll with PayrollDeduction, clinic admission with Patient and Ward, a loan folder with 2 repositories, which is an invented case and expects the finding, a gym membership folder with 2 formatters. The clean twins of the clinic case, the gym case, the rental internal case, the chess checks case and the harvest case stand in the tree.
- Left out, domain services: BookingService with BookingValidator, and the same folder with BookingCancellationService. A validator beside 1 or 2 domain services is a naming suggestion at most, so no case grades it, as the note of the dropped story 9 says.
- Changed: the utilities folder and the documents folder become expected; the 2 records of test-folder-mirrors-its-code move into a folder of their own; the handover and the document row cases get their notes. Read the design case fee-files-moved-into-the-appointment-folder and the review case subfolder-that-names-a-kind-of-its-parent against D504, and change each line that D504 reverses.
- Held back: a new clean folder in business words takes the place of the harvest folder in the 5: bakery/catering with MenuTasting, TableSetting and DepositPayment. No judge has run on it. Theatre ticketing has run, so it is a normal clean case. No text runs on the 5 before the text is final.
- The other 4 held-back cases are written by an agent that has not seen the measured drafts, and each runs once.
- Known gaps on the first wordings: discount, the 2 rental cases, never found in 6 calls, and the chooser of label formats. They are targets of story 10, and stay gaps only where the maintainer says so at its stop.
- New, subfolders at a root: a root that holds admission/, letter/, referralletter/, dischargeletter/ and httpcall/ expects the finding; the clean twin holds admission/ and correspondence/. Several folders that each hold 1 kind of document beside each other are details of a part that needs 1 folder.
- No case expects or forbids a finding on the api folder or on the model folder with Order, OrderLine and Product.
- Land in 1 pull request with story 5, because the new lines fail on today's body and would disturb the suite of release 0.81.
- Cost: $0, no judge call.
- This story changes every eval line that the question of D504 reverses.
- Waiting for the author, taken out of the set because D504 does not settle them: the library catalogue with service/ beside remote/ that holds only SupplierCatalogueRequest and SupplierCatalogueResponse, and the validation folder with 3 validators beside the ValidationResult they return. No case expects or forbids a finding on either until the author answers.
- New, an interface with its implementations: `formats-with-their-interface-in-a-subfolder-beside-their-chooser`, `formats-in-an-impl-folder-below-their-interface` and `ways-to-remind-with-their-interface-in-a-subfolder-beside-their-chooser` are clean twins of the 2 chooser findings, and `roast-profiles-beside-a-batch-planner` is the finding where the class beside the implementations is no chooser, with its clean twin `roast-profiles-in-a-folder-beside-a-batch-planner`.
- New on 2026-12-24, 9 cases: `chooser-arrives-among-the-bindings-of-a-bindery`, a chooser added to an interface with its implementations; the folders judged blind, `persistence-folder-beside-the-exhibits-and-the-loans-of-a-museum` and `grading-scales-beside-the-grade-converter` with a finding, `show-narration-and-projector-in-folders-of-their-own` and `harvest-service-arrives-among-the-services-of-a-vineyard` clean; and the 2 moves that repeat the fault 1 folder down, `exhibit-and-loan-services-flat-in-a-services-folder` and `loan-services-beside-the-loan-repository`, each with a clean twin. The first 3 findings take a clean case of another domain as their twin, which their row names.
- Count: 109 new folder cases stand under plugins/laminar/evals/review/ on 2026-12-24. With the 25 class cases of story 6, they are the 134 new case folders of this change. The plan of 2026-12-22 named 45. The 3 chooser findings, `formats-beside-their-chooser`, `ways-to-remind-beside-their-chooser` and `stain-treatments-beside-their-adviser`, each have a borderline twin, and the first 2 have a clean twin too.
- Open point: the held-back folder bakery/catering with MenuTasting, TableSetting and DepositPayment does not stand in the tree on 2026-12-23, so the held-back line of the Verify is not shown yet.
- Open point: this story does not name its 5 held-back cases yet. Name them before the first paid call of story 10, so that no run of story 10 touches them.
- Decision: 2026-12-24 — 2 cases that were clean are findings: in `services/ticketing` the choice of a seat is part of the sale, and in the validation folder the crew and the hull are both about the entered boat. The old layouts stand in 2 new cases, `seat-choice-loose-beside-the-ticket-sale-of-a-cinema` and `crew-and-hull-checks-loose-beside-a-course-check`. `cinema-ticketing-under-a-services-folder` and `crew-hull-and-course-checks-in-a-validation-folder` keep their names and what they tested, get a layout that is clean now, and are the clean twins.
- Decision: 2026-12-24 — borderline, so both results pass: the payment folder and the inventory folder of `new-package-that-does-not-belong`, the driver folder and the vehicle folder of `driver-cache-inside-the-driver-folder`, and the equipment folder of `hive-and-topbar-folders-beside-each-other`, whose answer needs knowledge of the domain. The other lines of these cases do not change.
- Decision: 2026-12-25 — `crew-and-hull-checks-loose-beside-a-course-check` is borderline, so both results pass, because a reader who does not know the words of the domain cannot tell that the 2 checks belong together. In `seat-choice-loose-beside-the-ticket-sale-of-a-cinema` the choice of a seat stands in the wrong place, as a detail of the sale or as an entry that may belong outside the folder, so a finding stays expected, whichever of the 2 it says. This replaces the decision of 2026-12-24 for the validation folder.
- New on 2026-12-24, 6 cases judged blind: `harbour-signals-beside-their-switchboard`, `perfume-ingredients-beside-the-blender` and `nightly-jobs-beside-the-jobs-folder` with a finding, and `courses-with-their-interface-in-a-folder-beside-the-placement-adviser`, `pledge-with-its-redemption-and-its-ticket-printer` and `donor-and-donation-folders-beside-each-other` clean. The coordinating session graded them before the run at the request of the author, and the author has not confirmed them 1 by 1.
- Known gaps on 2026-12-24, with the texts that story 10 ended with: `remote-services-beside-the-service-folder` and `voucher-command-arrives-among-the-commands-of-a-shop`. The discounts, the insurance check beside the rental creation and the label formats are found now, so they are no known gaps any more.
- 2026-12-30: left open. Missing: the 5 held-back cases, named and in the tree before the first arm, 4 of them written by an agent that had not seen the drafts. The new cases are on public `main`.
- 2026-12-30 — Dropped: moved to epic-stable-eval-suite/story 3.20, by D526 (a).
