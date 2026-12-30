---
id: 7
type: story
title: "The class judge asks the same question of methods and fields"
parent: epic-belonging-with-siblings
covers: [REQ-10, REQ-11, REQ-12, REQ-18]
after: [5, 6]
refined: true
hitl: true
risk: medium
---

# The class judge asks the same question of methods and fields

## Description

1 question serves files, methods and fields, and the class judge takes the approach that worked on folders. A class finding names every member of the unnamed part, and a check shows whether the method judge has the same gap.

## Requirements

- **REQ-10 — Cases first:** WHEN the class judge body changes, the cases of story 6 shall already exist.
- **REQ-11 — Same question:** Both judge bodies shall hold the same question sentence, except the words of the scale.
- **REQ-18 — Same approach:** The class judge shall use the approach that story 5 shipped, with no rule of its own for the class.
- **REQ-11 — Every member:** Each positive target shall be found with all its members in 10 of 12 calls, unless the maintainer names it as a gap.
- **REQ-12 — Book classes:** `B2BUnitService` and `Customer` shall be clean at 12 calls.
- **REQ-11 — Latest scan:** `shipment-holds-the-latest-scan-of-its-carrier` shall be reported in at most 1 of 12 calls.
- **REQ-11 — Ordinary classes:** 30 ordinary classes shall give at most 2 new wrong findings.
- **REQ-11 — Controls:** No control line that today's body gets right in 5 of 6 calls shall lose 3 or more calls.
- **REQ-11 — Held back:** At least 3 of the 4 held-back cases shall pass at 12 calls, run once.
- **REQ-11 — Effort:** IF low effort raises more forbidden lines than high today, THEN the class judge shall stay at high.
- **REQ-18 — Method judge:** The method judge shall run with its present body on 4 methods and their clean twins at 12 calls.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-10 Cases first | The files that the Notes of story 7 name | WHEN the class judge body changes, the cases of story 6 shall already exist. | Stored run results and counts |
| REQ-11 Same question | The files that the Notes of story 7 name | Both judge bodies shall hold the same question sentence, except the words of the scale. | Read of both bodies |
| REQ-18 Same approach | The approach of story 5 | The class judge shall use the approach that story 5 shipped, with no rule of its own for the class. | Read of both bodies |
| REQ-11 Every member | The cases of story 6, both kinds | Each positive target shall be found with all its members in 10 of 12 calls, unless the maintainer names it as a gap. | Stored run results and counts |
| REQ-12 Book classes | The files that the Notes of story 7 name | `B2BUnitService` and `Customer` shall be clean at 12 calls. | Stored run results and counts |
| REQ-11 Latest scan | The clean case of the latest scan | `shipment-holds-the-latest-scan-of-its-carrier` shall be reported in at most 1 of 12 calls. | Stored run results and counts |
| REQ-11 Ordinary classes | The files that the Notes of story 7 name | 30 ordinary classes shall give at most 2 new wrong findings. | Stored run results and counts |
| REQ-11 Controls | The files that the Notes of story 7 name | No control line that today's body gets right in 5 of 6 calls shall lose 3 or more calls. | Stored run results and counts |
| REQ-11 Held back | The files that the Notes of story 7 name | At least 3 of the 4 held-back cases shall pass at 12 calls, run once. | Stored run results and counts |
| REQ-11 Effort | The files that the Notes of story 7 name | IF low effort raises more forbidden lines than high today, THEN the class judge shall stay at high. | Stored run results and counts |
| REQ-18 Method judge | 2 methods with a step about another thing, 2 with a step about the same thing that is no direct step | The method judge shall run with its present body on 4 methods and their clean twins at 12 calls. | Stored run results and counts |

Verify: Done when the question is the same sentence in both judge bodies except the words of the scale, the class judge uses the approach of story 5, every positive target of both kinds is found with all its members in 10 of 12 or is a gap that the maintainer named, B2BUnitService and Customer are clean at 12 calls, the clean case of the latest scan is reported in at most 1 of 12, no control line that today's body gets right in 5 or 6 of 6 loses 3 or more calls, at least 3 of the 4 held-back cases pass at 12 calls run once, 30 ordinary classes at 3 calls per arm give at most 2 new wrong findings, the effort and its reason are recorded, and the method judge ran with its present body on 4 methods and their clean twins at 12 calls.

## References

- parent — _bmad-output/.archive/epic-belonging-with-siblings/epic-belonging-with-siblings.md, section Requirements
- source — docs/records/decisions.md, D504
- local, not published — .workspace/reports/2026-12-22-belonging-with-siblings-scope.md, story 7
- local, not published — .workspace/reports/2026-12-22-belonging-with-siblings-design.md, section 6

## Notes

- Files: plugins/laminar/agents/review/simplicity/judge-class.md, plugins/laminar/workflows/review-judge.js for the effort, and the files that the approach of story 5 needs at this scale.
- Waits on story 27 of epic-release-0-81 because: both change the field rule of the class judge. Replaced by the decision of 2026-12-24 that releases this epic as 0.80.1, before the work of epic-release-0-81.
- Decision: 2026-12-23 — this story comes before the release of story 8 and no longer after it, because the folder result, the class result and the check of the method judge go out together.
- The effort goes to low only if the new text at low raises no more forbidden lines than today's body at high over the full control set. Else it stays at high.
- A miss of the method judge becomes a backlog story and no text here. The maintainer then says whether the release waits for it.
- Assumption: 4 methods in place of 2 in the check of the method judge, so that both kinds of step are measured.
- Not approved: the class part, about $49 by the scope, needs its own go before any paid step. State the estimate again after story 5, because the approach may cost more for each class. Replaced by the decision of 2026-12-23 that lifts the limit.
- Cost, by the scope and before the new cases: screens 144 calls $2.20, targets 408 calls $6.10, controls 1,284 calls $19.30, ordinary classes 180 calls $2.70, held back 48 calls $0.70, method judge 48 calls $0.70, which the 2 added methods double, verify stage 192 calls $9.60. The arm at high effort costs more per call, so measure it in the first screen.
- Stops: after 2 texts that fail the screen, or where a final text reports 1 of the 2 book classes in 2 or more of 6.
- The 30 ordinary classes come from the repositories of story 3, by a rule written before any call, and an agent that does not know which text reported a class gives the verdicts. The 4 methods and their twins are written in this story before its first paid call, with answers that the maintainer confirms.
- Answered: the wait on story 27 of epic-release-0-81 does not hold. Replaced by the decision of 2026-12-24 that releases this epic as 0.80.1, before the work of epic-release-0-81.
- Built on 2026-12-24: judge-class.md says when a field that names another thing is still a part, and judge-class-inner-abstractions.md asks of each public method, and of each field of a type that holds values, whether it belongs to what the class name describes. The second body runs at low effort and judge-class.md stays at high.
- Class rounds of 2026-12-24: the first round measured the first questions on the existing and the new cases, the next 2 rounds cut the wrong reports of the question of belonging with clearing sentences, at most 3 calls for most counts, and the last class round measured the bodies as built at 12 calls.
- Measured in the last class round, calls with a finding of 12, old body then new: air shipping on Product 5 and 5, the partner answer in a domain type 12 and 12, the latest scan city and time 12 and 11, the retry fields 0 and 0; the 6 clean classes 7 of 72 and 0 of 72. The second judge, measured draft then built body: 4 and 5, 6 and 9, 0 and 0, 0 and 0; clean 2 of 72 and 0 of 72.
- Known gaps: the join of LessonService; reservePickup of Shipment, 1 of 12 calls; the approval on Vessel; the retry fields of a polling state, which each class judge finds in 0 of 12 calls; and the air shipping rule on Product, which each class judge finds in 5 of 12 calls. The 6 class cases of backlog 193, the pickup of Shipment among them, fail with the released body too and are no loss of this change.
- Refuter control on 2026-12-24, closed: with the first attempt the refuter refuted the true finding on the latest scan in 12 of 12 calls, by the sentence on what happened to the whole. Without that sentence in the rules it refutes 0 of 12, and 0 of 12 on the copied payment time. judge-class.md then finds the latest scan in 12 of 12 calls and reports 0 of 42 on 5 clean classes.
- Not run: the 30 ordinary classes, B2BUnitService and Customer, the held-back cases, the check of the method judge, and any call of judge-class-inner-abstractions.md on its text in force, which the second suite of story 8 holds.
- 2026-12-30: left open. Missing: the runs that the notes name as not run: the 30 ordinary classes, `B2BUnitService` and `Customer`, the held-back cases and the check of the method judge.
- 2026-12-30 — Dropped, by D526 (a): the judge is released since 0.80.1, and the runs that are missing fall away with stories 8.5 to 8.7.
