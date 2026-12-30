---
id: 1
type: story
title: "The rulings that the evals rest on"
parent: epic-belonging-with-siblings
covers: [REQ-01]
after: []
refined: true
hitl: true
risk: high
---

# The rulings that the evals rest on

## Description

Every expected line of the new eval cases rests on a decided entry of the decisions record. The author has answered the open questions.

## Requirements

- **REQ-01 — Methods and fields:** The decisions record shall hold whether the folder question holds for public methods and fields.
- **REQ-01 — Subfolders:** The decisions record shall hold whether a subfolder is asked the same question as a file, with its siblings in view.
- **REQ-01 — Controller case:** D504 or this ticket shall hold whether the invented controller case expects its finding.
- **REQ-01 — Trade:** The decisions record shall hold the trade of the first release that the author accepted.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 Methods and fields | The files that the Notes of story 1 name | The decisions record shall hold whether the folder question holds for public methods and fields. | Read of the files and the output of their checks |
| REQ-01 Subfolders | The files that the Notes of story 1 name | The decisions record shall hold whether a subfolder is asked the same question as a file, with its siblings in view. | Read of the files and the output of their checks |
| REQ-01 Controller case | The files that the Notes of story 1 name | D504 or this ticket shall hold whether the invented controller case expects its finding. | Read of the files and the output of their checks |
| REQ-01 Trade | The files that the Notes of story 1 name | The decisions record shall hold the trade of the first release that the author accepted. | Read of the files and the output of their checks |

Verify: Done when D504, a new entry or, for the invented case, this ticket answers 4 questions: whether D504 holds for public methods and fields; whether a subfolder is asked the same question as a file, with its siblings in view; whether a new case of a controller, a service and 2 repositories is expected or only allowed at low confidence; and whether the author accepts at most 3 wrong findings on 60 ordinary folders with a new positive line that may be missed; and no case that story 2 lists is marked as open.

## References

- parent — _bmad-output/.archive/epic-belonging-with-siblings/epic-belonging-with-siblings.md, section Requirements
- source — docs/records/decisions.md, D504, D151

## Notes

- Files: docs/records/decisions.md.
- Cost: $0.
- Answered in D504, decided 2026-12-22: files, subfolders, public methods and fields, and the trade of the first release. The answers on single folders stand in the eval cases.
- Decision: 2026-12-22: the case of a controller, a service and 2 repositories is invented and expects the finding. D151 stays as it is for a case built on a book listing, so the 2 do not conflict.
- Decision: 2026-12-22: the author accepts at most 3 wrong findings on 60 ordinary folders, and named new positive lines that may be missed.
- Evidence, methods and fields: docs/records/decisions.md, D504, the sentence on the public methods and the fields of a class.
- Evidence, subfolders: D504, the sentence that names a file or a subfolder of a folder as an inner abstraction.
- Evidence, controller case: the decision above on the invented case, and the row of the case in the evals README.
- Evidence, open cases: the Notes of story 2 mark no case as open.
- Decision: 2026-12-22: stories 2, 3 and 6 wait on the ruling, not on its landing on main.
- Evidence, trade: docs/records/decisions.md, D504, the sentence of the Decision line on the first release.
