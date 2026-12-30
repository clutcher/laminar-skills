---
id: 9
type: story
title: "Code-style and design place services and a validator as D504 says"
parent: epic-belonging-with-siblings
covers: [REQ-08]
after: []
refined: true
hitl: true
risk: medium
---

# Code-style and design place services and a validator as D504 says

## Description

A writer who follows code-style or the design skill no longer puts 2 services beside a validator in the services folder of a domain layer. The review and the writer then agree.

## Requirements

- **REQ-08 — Writer places:** The 4 named places shall keep 1 service with 1 validator in `domain/services`.
- **REQ-08 — Second service:** WHEN a second service arrives, the 4 named places shall move the validator out.
- **REQ-08 — Writer proof:** The writer A/B shall run on 1 new case with 2 domain services that needs a validator.
- **REQ-08 — Open forms:** No changed sentence shall decide the form of an api folder or a model folder.
- **REQ-08 — Old eval lines:** IF a design or code-style eval line disagrees with D504, THEN the builder shall name it to story 2.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-08 Writer places | The files that the Notes of story 9 name | The 4 named places shall keep 1 service with 1 validator in `domain/services`. | Read of the files and the output of their checks |
| REQ-08 Second service | The files that the Notes of story 9 name | WHEN a second service arrives, the 4 named places shall move the validator out. | Read of the files and the output of their checks |
| REQ-08 Writer proof | 1 new writer case | The writer A/B shall run on 1 new case with 2 domain services that needs a validator. | Writer A/B |
| REQ-08 Open forms | The files that the Notes of story 9 name | No changed sentence shall decide the form of an api folder or a model folder. | Read of the files and the output of their checks |
| REQ-08 Old eval lines | The files that the Notes of story 9 name | IF a design or code-style eval line disagrees with D504, THEN the builder shall name it to story 2. | Read of the files and the output of their checks |

Verify: Done when SKILL.md, modules.md section 3, classes.md and design-checks.md of code-style and design state a placement in which 1 service with 1 validator stays in domain/services and a second service moves the validator out, no sentence decides the form of an api folder or a model folder, the writer A/B ran on 1 new case of a domain services folder with 2 services that needs a validator, check-consistency and the checklist are clean, and each design or code-style eval line on these folders that disagrees with D504 is named to story 2.

## References

- parent — _bmad-output/.archive/epic-belonging-with-siblings/epic-belonging-with-siblings.md, section Requirements
- source — docs/records/decisions.md, D504, D339
- local, not published — .workspace/reports/2026-12-22-belonging-with-siblings-contradictions.md, section 1.4

## Notes

- Files: plugins/laminar/skills/code-style/SKILL.md, plugins/laminar/skills/code-style/references/modules.md (section 3), plugins/laminar/skills/code-style/references/classes.md, plugins/laminar/skills/design/references/design-checks.md.
- spring.md and the check message of LoosePieces.mjs stay as they are: spring.md only gives name words, is 14 characters under its limit and places no validator, and the message prints on every split by kind, also where no validator is involved.
- Cost: the writer A/B needs 1 new case first, a domain services folder with 2 services that needs a validator. About $9, inside the $80 stop, with the go of the person who runs the session.
- Lands with the folder release.
- This story changes no eval line. Story 2 changes them.
- Dropped: 2026-12-23 — the text change is withdrawn, and the 4 named files keep their earlier text on validators. A validator beside 1 or 2 services in the services folder of a domain layer is a naming suggestion at most, so no eval case grades it and no placement rule is owed. The writer A/B is not needed.
