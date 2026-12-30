---
id: 8
type: story
title: "The release of the folder judge and the class judge"
parent: epic-belonging-with-siblings
covers: [REQ-09, REQ-17]
after: [5, 7]
refined: true
hitl: true
risk: high
---

# The release of the folder judge and the class judge

## Description

A person gets the folder result, the class result and the check of the method judge in 1 release, and the release note says what they do and what they miss.

## Requirements

- **REQ-17 — 1 release:** The folder judge and the class judge shall go out in the same version of the plugin.
- **REQ-09 — End to end:** Every case with a module judge line or a class judge line shall run once end to end.
- **REQ-09 — Attribution:** IF a line newly fails, THEN an A/B at 12 calls per arm shall attribute it.
- **REQ-09 — Release note:** The release note shall name the new findings, the missed lines and the known gaps.
- **REQ-09 — Independent review:** The release note shall say how to start an independent review.
- **REQ-09 — Missed lines:** A backlog ticket shall hold each missed line.
- **REQ-09 — Version:** `move-the-version` shall move the version of the plugin.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-17 1 release | The version that move-the-version writes | The folder judge and the class judge shall go out in the same version of the plugin. | Read of the version and its commits |
| REQ-09 End to end | The files that the Notes of story 8 name | Every case with a module judge line or a class judge line shall run once end to end. | Stored run results and counts |
| REQ-09 Attribution | The files that the Notes of story 8 name | IF a line newly fails, THEN an A/B at 12 calls per arm shall attribute it. | Stored run results and counts |
| REQ-09 Release note | The files that the Notes of story 8 name | The release note shall name the new findings, the missed lines and the known gaps. | Read of the release note |
| REQ-09 Independent review | The files that the Notes of story 8 name | The release note shall say how to start an independent review. | Read of the release note |
| REQ-09 Missed lines | The files that the Notes of story 8 name | A backlog ticket shall hold each missed line. | Read of the backlog |
| REQ-09 Version | The files that the Notes of story 8 name | `move-the-version` shall move the version of the plugin. | Output of the skill |

Verify: Done when 1 version holds the folder judge and the class judge, every case with a module judge line or a class judge line, those of today and the new ones, ran once end to end, each newly failing line is read and attributed by an A/B at 12 calls per arm, the release note names the new findings a team will see, the lines below 10 of 12, the gaps that stories 10, 5 and 7 ended with, the result of the check of the method judge, and how to start an independent review, a backlog ticket holds each missed line, and the version is moved by move-the-version.

## References

- parent — _bmad-output/.archive/epic-belonging-with-siblings/epic-belonging-with-siblings.md, section Requirements
- local, not published — .workspace/reports/2026-12-22-belonging-with-siblings-scope.md, story 8

## Notes

- Files: the version files of the plugin and its release note, by .claude/skills/move-the-version/SKILL.md.
- Decision: 2026-12-24 — this branch is released before the branch write/review-any-abstraction, because its change is small and measured. The other branch takes over the new texts of the folder judge and the class judge when it is brought onto main.
- Decision: 2026-12-23 — the release comes last and holds the folder result, the class result and the check of the method judge. No part of it ships alone.
- Cost: 275 cases name the module judge or the class judge on 2026-12-24, 154 of them the module judge, so about $52.25 end to end at $0.19, with the 25 cases that story 6 holds so far. It needs the go of the person who runs the session for a full suite. The scope priced about 88 cases, $16.70, for the folder judge alone.
- Decision: 2026-12-24 — this epic is released as 0.80.1, before the work of epic-release-0-81, which keeps its number 0.81.0.
- Check beyond the criteria, because the risk is high: the maintainer reads the release note against the list of missed lines before the version moves.
- State on 2026-12-24: the texts are final, the version is moved from 0.80.0 to 0.80.1, and the release note stands in the README. Open: the pull request, the word to the reader of the consumer contract, the deploy, 1 run on the deployed version and the check of the method judge. Backlog 193, 194 and 195 hold the missed lines. Story 4, the independent review, which this story comes after, is not built, so the release note gives the headless start and no report says that a review was not independent.
- Version: 2026-12-24 — 0.80.1, a patch number by the ruling of the maintainer. The sentence of move-the-version on every other change to the skill set counts it as a minor version, because a patch asks that the structure of the report and the way it is invoked stay the same, and here --judges takes 2 new judge names and review-evidence.md holds a new line. A reader that reviews at whole scales is not affected.
- Consumer contract: 2026-12-24 — 1 row gains values, scope.judges and scope.paths of review.sarif, because scope.judges can name judge-simplicity-class-inner-abstractions and judge-simplicity-module-inner-abstractions; its form and the way a reader reads it stay. release.mjs lists 10 more rows, whose source files changed and whose fields did not.
- First suite on 2026-12-24: 247 of 275 cases pass, $35.23. Then 3 texts changed: the first folder judge, the evidence of the second folder judge and 1 sentence in the rules of both class judges.
- Second suite on 2026-12-24, on the final texts: 188 of 198 cases pass, $25.80. It holds the cases with a folder judge and those where the class judge raised an Unnamed Part Failure in the first suite. The other 77 cases ran only in the first suite, where 12 of them fail. 9 failures of the first suite pass, 7 still fail and 3 are new: the stock data case passes 3 of 3 repeats, the crew and hull checks 1 of 3, the remote insurance check 0 of 3.
- Not run: the check of the method judge that the verify line names.
- Repair on 2026-12-24, after the first suite: the text of the first folder judge lost 5 folders, 6 of 60 calls, and the text in force finds them with the right details in 59 of 60. The second folder judge also names the inner abstraction that takes the details, so a finding is in the change where the change added only that one. 1 sentence left the rules of both class judges, because the refuter quoted it against a true finding.
- Refuter on folders, 2026-12-24: a second text of the rules that the refuter reads was measured and not adopted, because it lets 44 of 84 wrong findings survive, where the present rules let 12. Backlog 194 holds it.
- Known gaps of the folders: the seat choice beside the ticket sale of a cinema, found in 3 of 12 calls; the files of the hive beside topbar/, 0 of 5 suite runs; remote/ beside service/ and the voucher command among the commands of a shop, 0 of 2 suite runs each; the remote insurance check, 2 of 12 calls; the crew and hull checks, 10 of 12 calls and 1 of 4 suite runs; the cart and the voucher, which the judge finds in 12 of 12 calls and the refuter and the verifier drop in 2 of 12; and some ordinary folders.
- Known wrong reports on clean cases: the planetarium folder show-narration-and-projector-in-folders-of-their-own, which the first folder judge reports in 5 of 12 calls, where the old body did in 9; held-order-status-in-business-words, which the class judge reports in 2 of 5 suite runs, where the old body did in 3 of 12 calls; order-summary-that-the-order-implements, which the second class judge reports in 2 of 4 suite runs on the text before its last change.
- Known gaps of the classes: the join of LessonService; reservePickup of Shipment, 1 of 12 calls; the approval on Vessel; the retry fields of a polling state, which each class judge finds in 0 of 12 calls; and the air shipping rule on Product, which each class judge finds in 5 of 12 calls. The 6 class cases of backlog 193, the pickup of Shipment among them, fail with the released body too and are no loss of this change.
- 2026-12-30: left open. Missing: the check of the method judge and its result in the release note, and the A/B at 12 calls of each newly failing line. Release 0.80.1 holds both judges, and every case ran end to end.
- 2026-12-30 — done by D526 (b): released with 0.80.1. What is still open moved to epic-judges-become-small-questions/story 8.12.
