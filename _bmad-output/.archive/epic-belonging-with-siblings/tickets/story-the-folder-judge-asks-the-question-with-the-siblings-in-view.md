---
id: 5
type: story
title: "The folder judge asks the question with the siblings in view"
parent: epic-belonging-with-siblings
covers: [REQ-02, REQ-06, REQ-07]
after: [2, 3, 10]
refined: true
hitl: true
risk: high
---

# The folder judge asks the question with the siblings in view

## Description

The folder judge of the plugin takes the result of story 10, writes 1 answer for each child before its findings and finds a part that no folder names. The common layered folder stays clean.

## Requirements

- **REQ-02 — Cases first:** WHEN the body changes, the cases of story 2 shall already exist.
- **REQ-07 — Result of story 10:** The shipped judge shall be the approach or the text that story 10 ended with.
- **REQ-06 — Written answers:** The folder judge shall return 1 `childAnswers` entry for each child before its findings.
- **REQ-07 — Targets:** Each target line shall be found in 10 of 12 calls, unless story 10 ended with it as a named gap.
- **REQ-07 — Clean targets:** Each clean target shall be reported in at most 1 of 12 calls.
- **REQ-07 — Controls:** No unchanged control line that today's body gets right in 5 of 6 shall lose 3 calls.
- **REQ-07 — Ordinary folders:** At most 3 of 60 ordinary folders shall get a wrong finding, at most 1 more than today.
- **REQ-07 — Held back:** At least 4 of the 5 held-back cases shall pass at 12 calls, run once.
- **REQ-07 — Verify stage:** The refuter and the verifier shall keep each of 4 positive targets in 10 of 12 calls.
- **REQ-07 — No lowered bar:** IF a target line fails its bar, THEN the builder shall report it and keep the bar.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-02 Cases first | The files that the Notes of story 5 name | WHEN the body changes, the cases of story 2 shall already exist. | Stored run results and counts |
| REQ-07 Result of story 10 | The end of story 10 | The shipped judge shall be the approach or the text that story 10 ended with. | Read of the files |
| REQ-06 Written answers | The files that the Notes of story 5 name | The folder judge shall return 1 `childAnswers` entry for each child before its findings. | Stored run results and counts |
| REQ-07 Targets | The target set of story 10, the pottery checks, the chess checks and the depot | Each target line shall be found in 10 of 12 calls, unless story 10 ended with it as a named gap. | Stored run results and counts |
| REQ-07 Clean targets | The clean twins and controls of story 10 | Each clean target shall be reported in at most 1 of 12 calls. | Stored run results and counts |
| REQ-07 Controls | The files that the Notes of story 5 name | No unchanged control line that today's body gets right in 5 of 6 shall lose 3 calls. | Stored run results and counts |
| REQ-07 Ordinary folders | The sample of story 3 | At most 3 of 60 ordinary folders shall get a wrong finding, at most 1 more than today. | Stored run results and counts |
| REQ-07 Held back | The held-back cases of story 2 | At least 4 of the 5 held-back cases shall pass at 12 calls, run once. | Stored run results and counts |
| REQ-07 Verify stage | The files that the Notes of story 5 name | The refuter and the verifier shall keep each of 4 positive targets in 10 of 12 calls. | Stored run results and counts |
| REQ-07 No lowered bar | The files that the Notes of story 5 name | IF a target line fails its bar, THEN the builder shall report it and keep the bar. | Stored run results and counts |

Verify: Done when, in order: the shipped judge is what story 10 ended with; each target line of story 10, the pottery checks, the chess checks and the depot line are found in 10 or more of 12 calls, except the gaps that the maintainer named at the stop of story 10; every clean target is reported in at most 1 of 12, among them portrait-and-framing-at-the-root-of-a-portrait-service; every expected and forbidden line of the module judge ran 6 calls per arm and no line that today's body gets right in 5 or 6 of 6 loses 3 or more calls, except the changed lines; the ordinary folders give at most 3 of 60 with a wrong finding and at most 1 more than today's body; 4 of the 5 held-back cases pass at 12 calls, run once; 4 positive targets are each kept by the refuter and verifier in 10 of 12; the wording-test record exists; check-consistency and the checklist are clean.

## References

- parent — _bmad-output/.archive/epic-belonging-with-siblings/epic-belonging-with-siblings.md, section Requirements
- source — docs/records/decisions.md, D504
- source — story 10 of this epic, the chosen approach and its counts
- local, not published — .workspace/reports/2026-12-22-belonging-with-siblings-scope.md, story 5 and section 4

## Notes

- Files: plugins/laminar/agents/review/simplicity/judge-module.md, plugins/laminar/workflows/review-judge.js, .claude/skills/run-checklist/scripts/fake-run/workflow-fake-run.mjs, the module tests under .claude/skills/run-checklist/tests/review-scripts/, .claude/skills/run-checklist/data/vocabulary.md for the new word childAnswers. Where story 10 chooses a second call, a fact of the script or another model, the files of that approach join this list at pickup.
- Decision: 2026-12-23 — the candidate text of 2026-12-23 does not ship alone. It is the version to beat in story 10, and it ships only where the maintainer chooses it at the stop of story 10.
- The judge returns 1 written entry for each child in the field childAnswers before its findings, so the return form of the module judge changes: the schema in review-judge.js requires the field, its tests change with it, and the fake run returns it.
- No docs/interfaces.md stands on this branch or on main. Where one exists at pickup and states the return form, it changes too.
- Ground: a call counts as found only where it names every child that the row of the case lists and answers no other child as a detail.
- WHERE a finding names OrderLine without Order, it is no found call, and the builder reports it.
- Clean line of the bar: the case portrait-and-framing-at-the-root-of-a-portrait-service holds the answer that the root of a portrait service covers framing beside the portrait. An earlier wording reported a root of this shape in 6 of 6 calls.
- A run of story 10 on the same final text counts here and is not paid twice.
- Cost, by the scope and before story 10: controls 780 calls, $11.70, and about $3 more for the new inputs; ordinary folders 180 calls, $2.70; held back 60 calls, $0.90; verify stage 192 calls, $9.60; targets about $12.80, which the runs of story 10 replace in part. State each estimate again at pickup, because the approach may cost more for each folder, and the cost after each run, each with the go of the person who runs the session.
- Stops: at $80 with no folder judge ready (replaced by the decision of 2026-12-23 that lifts the limit); where 3 or more of the first 20 ordinary folders get a wrong finding. A failed bar goes back to the maintainer and starts no new text here. Where more than 20 of 60 folders are reported, also rightly, the count goes to the author before the release.
- Where the maintainer chooses today's judge at the stop of story 10, this story is dropped, the cases of story 2 go to the backlog with the results, and story 4 still ships.
- Run every measurement call from a headless session, which copies no session message into the agents.
- Story 2 lands in the same pull request.
- Assumption: the text waits on the branch of the epic until story 8, because a deploy from main would release it alone.
- From backlog 142: the confidence of the module judge, which it sets by the count of children, is settled with this text. From backlog 2: the sentence on a file of the kind its folder names is measured here or ruled out.
- Check beyond the criteria, because the risk is high: an independent review of the changed judge body before the commit.
- Built on 2026-12-24: judge-module.md narrows the whole by the path, predicts its parts, names the choice of the folder and answers for each child, and judge-module-inner-abstractions.md is the second call of story 10. Its patterns on the mix of layers and on business logic beside domain objects are gone, and the child count no longer sets the confidence.
- Measured on 2026-12-24 at 12 calls: the first body alone finds 0, 0 and 1 of 12 on 3 target findings, where the old body finds 12, 0 and 6, and the second body finds 12 of 12 on each, so only the pair holds. Neither body finds the Prediction Failure of barrel-re-exports-the-domain-model, and the old body does not either. On 4 clean folders the first reports 0 of 48 calls and the second 1 of 48, Order.java as a detail of a missing model.
- Repair on 2026-12-24, because the measured first body lost folders on which it had never run: a name that holds a word only software developers know now shows that the folder chose what code its inner abstractions contain. On cart and voucher, patient and ward, order and its line, the consignment and the app folder it names the right details in 59 of 60 calls, the first attempt in 6 and the old body in 11. 18 of 19 clean folders are never reported, and the planetarium is in 5 of 12.
- Known gaps: the seat choice beside the ticket sale of a cinema, found in 3 of 12 calls; the files of the hive beside topbar/, 0 of 5 suite runs; remote/ beside service/ and the voucher command among the commands of a shop, 0 of 2 suite runs each; the remote insurance check, 2 of 12 calls; the crew and hull checks, 10 of 12 calls and 1 of 4 suite runs; the cart and the voucher, which the judge finds in 12 of 12 calls and the refuter and the verifier drop in 2 of 12; and some ordinary folders.
- Not run on the final bodies: the full control set of the module judge, the ordinary folders, the held-back cases and the verify stage on 4 targets. The full suite of the release is the control.
- 2026-12-30: left open. Missing: the bars on the final bodies: the control set of the module judge, the ordinary folders, the held-back cases and the verify stage on 4 targets did not run, and no record shows that the maintainer named each missed target as a gap.
- 2026-12-30 — Dropped, by D526 (a): the judge is released since 0.80.1, and the bars on its final text are replaced by story 8.11.
