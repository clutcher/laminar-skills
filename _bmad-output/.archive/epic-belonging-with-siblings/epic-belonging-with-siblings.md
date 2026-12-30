---
type: epic
title: "The review asks what each part belongs to with its siblings in view"
sources: [docs/records/decisions.md]
companions: []
after: []
status: dropped
refined: true
risk: high
---

# The review asks what each part belongs to with its siblings in view

## Description

The folder judge and then the class judge ask what each file, method and field is for, with the other parts of the same name in view. A part that no name holds is found, and a folder with 1 file for each part stays clean. D504 holds the question, and the eval cases hold the answers for single folders. The hard part is a child that is about the same thing and is no direct part of it; it is solved on folders first, then moved to classes and checked on methods, and all of it is released together.

## Outcome

A person who runs a review gets the unnamed part that the review misses today, and gets no wrong finding on the common layered folder.

## Requirements

- **REQ-01 — Decided expectations:** WHEN an eval case states an expected or forbidden line, the line shall rest on the question of D504, with its answer in the case.
- **REQ-02 — Folder evals first:** WHEN the folder judge body changes, the folder eval cases shall already exist and pass the integrity pass.
- **REQ-03 — Ordinary folders:** WHEN today's folder judge is measured on the sample of ordinary folders, the story shall record a verdict for every reported folder.
- **REQ-04 — Independent review:** WHERE the host can stop the copy, its judges, refuter and verifier shall receive 0 messages of that session.
- **REQ-05 — Not independent:** IF the host cannot stop the copy of session messages, THEN the report shall say that the review was not independent.
- **REQ-06 — Folder question:** WHEN the folder judge reads a folder, it shall write 1 entry for each child before it writes a finding.
- **REQ-07 — Folder gate:** IF a bar of the folder gate fails outside the gaps named under REQ-16, THEN the folder judge text shall not be released.
- **REQ-09 — Release note:** WHEN the judges are released, the release note shall name the new findings, the missed lines and the way to an independent review.
- **REQ-10 — Class evals first:** WHEN the class judge body changes, the method and field eval cases shall already exist and pass the integrity pass.
- **REQ-11 — Class question:** WHEN the class judge reports an unnamed part of methods or fields, its finding shall name every member of that part.
- **REQ-12 — Clean book classes:** WHEN the class judge reads `B2BUnitService` or `Customer`, it shall report no unnamed part.
- **REQ-13 — Direct part on folders:** WHEN a child is about the whole and is no direct part of it, the folder judge shall report it in 10 of 12 calls.
- **REQ-14 — Clean folders stay clean:** WHEN every child of a folder is a direct part, the folder judge shall report the folder in at most 1 call of its set.
- **REQ-15 — Unseen cases:** WHEN an approach meets the bar on the target set, it shall meet the bar on new cases with answers that the maintainer confirmed.
- **REQ-16 — Stop of the search:** IF no approach meets the bar within its limits, THEN the maintainer shall choose between the candidate text with named gaps and today's judge.
- **REQ-17 — 1 release:** The folder result and the class result shall go out in 1 version of the plugin.
- **REQ-18 — Same approach at every scale:** WHEN the folder result is moved to the class judge, the class judge shall hold no separate rule for its scale.

## Story Coverage Matrix

| Story | Slice | Requirements Covered |
| --- | --- | --- |
| **1** | The rulings that the evals rest on | REQ-01 |
| **2** | The folder eval cases | REQ-01, REQ-02 |
| **3** | The sample of ordinary folders and today's rate | REQ-03 |
| **4** | A review that does not know the conversation | REQ-04, REQ-05 |
| **10** | The folder judge tells a direct part from a detail | REQ-13, REQ-14, REQ-15, REQ-16 |
| **5** | The folder judge asks the question with the siblings in view | REQ-02, REQ-06, REQ-07 |
| **9** | Code-style and design place services and a validator as D504 says | none, dropped; REQ-08 retired |
| **6** | The class eval cases, methods and fields | REQ-01, REQ-10, REQ-12 |
| **7** | The class judge asks the same question of methods and fields | REQ-10, REQ-11, REQ-12, REQ-18 |
| **8** | The release of the folder judge and the class judge | REQ-09, REQ-17 |

## Done when

- The folder judge and the class judge are released together or stopped by a stop of this epic, and each story holds 1 line of evidence for each part of its Verify line.
- The folder with 1 facade, 1 service, 1 repository and Order is reported in at most 1 of 12 calls.
- Each target of story 10 is found in 10 or more of 12 calls, or the choice of the maintainer at the stop of story 10 stands in the decisions record.
- Each known gap stands in the release note and in a backlog ticket.
- Each paid run stands with its estimate, its go and its measured cost.

## Boundaries

- Non-goal: a change of the method judge or of UP1. The method judge gets 1 check in story 7 and no text.
- Non-goal: imports as evidence for the folder judge, a script pre-check on names, a higher effort, a separate rule for each scale, and a rule on groups, counts, name words, name endings, kinds of class or kinds of folder.
- A stronger model, a second call and the kind of declaration of a file as a fact are measured in story 10 alone, and stories 5 and 7 take 1 of them only where the maintainer approved it there.
- Non-goal: a second subject in a class name, and a folder split that the names promise and the signatures do not show. Both are in the backlog.
- Non-goal: a book note. It already stands in the book project.

## References

- source — docs/records/decisions.md, D504
- local, not published — .workspace/reports/2026-12-22-belonging-with-siblings-scope.md, the scope with the order, the bars, the costs and the stops
- local, not published — .workspace/reports/2026-12-22-belonging-with-siblings-analysis.md, section 5, the case list
- local, not published — .workspace/reports/2026-12-22-belonging-with-siblings-design.md and -contradictions.md

## Notes

- Decision: 2026-12-22 — the work is 1 standalone epic. The order is 1, then 2, 3 and 4 side by side, then 5 and 9, then 8. Story 6 can start after 1, and story 7 lands after 8 has shipped. Story ids keep the numbers of the scope, and 9 is the story added after it. Replaced by the order of 2026-12-23.
- Decision: 2026-12-22 — the first release accepts a missed finding before a false one.
- Decision: 2026-12-22 — nothing of this epic lands on `main` between the start of story 24 and the end of story 26 of epic-release-0-81. The epic runs in its own worktree from `origin/main` and lands after 0.81.0, unless the maintainer wants it before story 24.
- Decision: 2026-12-22 — every A/B takes the judge body on `origin/main` as its base, not the body on an older branch.
- Decision: 2026-12-22 — the release of story 8 waits for story 9, so that a writer does not produce a layout that the released judge reports.
- Decision: 2026-12-22 — story 2 holds the 22 cases of the scope and the cases that later rulings and measurements added. 109 new folder cases stand in the tree on 2026-12-24, where the plan named 45, and story 6 adds 25 class cases.
- Decision: 2026-12-22 — the folder part, about $76 by the prices of the scope, is approved with a stop at $80. The class part, about $49, is not approved and needs its own go. Replaced by the decision of 2026-12-23 that lifts the limit.
- Decision: 2026-12-22 — the trade of the first release is accepted: at most 3 wrong findings on 60 ordinary folders, and named new positives may be missed. The known gaps were discount, the 2 rental cases, and the chooser where it fails its bar; they are targets of story 10 now, and stay gaps only where the maintainer says so at its stop.
- Decision: 2026-12-22 — D504 holds for public methods and fields. A subfolder is asked the same question as a file, with its siblings in view, and no folder name has a rule of its own.
- Decision: 2026-12-22 — the person who runs the session approved the 9 stories.
- Decision: 2026-12-23 — 1 new wording is not enough. The candidate text of 2026-12-23 finds 14 of 20 real problems in ordinary folders against 5 of 20 today and reports 0 of 12 clean ones, but it loses the label formats beside their chooser, and 3 later wordings each gained some folders and lost others. Every judge is unstable on a child that is about the same thing and is no direct part of it.
- Decision: 2026-12-23 — the direct part is solved on folders first, then moved to public methods and fields and checked on methods, and all of it is released together. The candidate text does not ship alone; it is the version to beat. There is no separate rule for each scale.
- Decision: 2026-12-23 — the order is 1, then 2, 3 and 4 side by side, then 10, then 5 and 6 side by side, then 7, then 8. Story 10 is new, story 5 takes its result, story 6 needs its answer on what a direct part is, and story 8 comes last.
- Decision: 2026-12-23 — story 10 stays 1 story with a design step at $0, small tests and a stop, and it promises no wording. Its paid part, about $32, needed its own go. Its bar is a proposal until the maintainer says yes.
- Decision: 2026-12-23 — story 10 and its bar of 10 of 12 calls are approved; the story is refined and in progress. The maintainer approved its start; paid work stays inside the limit of $135 for the folder work, of which about $127 is spent; small test 1 ran inside it, the third approach, about $3, has no go yet, and no paid work beyond $135 has a go.
- Decision: 2026-12-23 — story 8 no longer waits for story 9, which stays dropped, and REQ-08 is retired. This replaces the wait of 2026-12-22.
- Decision: 2026-12-23 — the maintainer lifts the money limit of this epic, so the folder work, the same question on methods and fields, and the release are finished with full measurements; this replaces the limit of $135. The estimate is still stated before each paid run and the cost after it.
- Decision: 2026-12-24 — story 10 ends with a pair of questions on folders, each in a call of its own: whether each child belongs to what the whole path describes, and which choice the inner abstractions make next, with what each answer is for and whether 1 of them takes several others as 1 thing. The pair finds 50 of 57 folders and reports no clean one, by most calls of 2 or 3. The direct question business or technical, a separate script on 2 answers, and the changed rules of the refuter are dropped, and story 10 says why.
- Decision: 2026-12-24 — the refuter and the verifier do not change for folders, because the verifier keeps 21 of 22 right reports that the refuter had refuted.
- Known misses of the folder pair at the end of story 10: a remote folder beside a service folder, the voucher command among the commands of a shop, and 5 ordinary folders. The author closes the search on folders with them. The list of the release stands below.
- Cost on 2026-12-24: about $297.7 for the folder work and $13.88 for the first measurement on classes.
- Cost: a Sonnet call at low effort is measured at $0.024 to $0.034, a refuter or verifier call at $0.05 (assumed), an end-to-end case at $0.19. Agents that operate and read are about 20% on top (assumed). The class judge part is about $49, a figure that took a Sonnet call at $0.015.
- Stop: a step that passes 2 times its estimate waits for the person who runs the session.
- Related tickets, to update when the named story closes: backlog 18 closes by story 5 at 10 of 12 or more; backlog 2 keeps its sentence on test substitutes and its sentence on a file of the kind its folder names moves to story 5; backlog 180 closes by stories 5 and 7; backlog 142 keeps its wording lines and the confidence of the module judge moves to story 5; backlog 96 gets the git status read of story 4; backlog 46 and 40 stay open with a note; story 27 of epic-release-0-81 goes before story 7, which the decision of 2026-12-24 that releases this epic first replaces; story 5 of epic-release-0-80-0 gets a note, because its fixture runs again after story 5.
- Built on 2026-12-24: the folder judge writes the narrowed whole of the path, the predicted parts, the choice of the folder and 1 answer for each child before its findings. A second folder judge asks which choice the inner abstractions make next. The class judge says when a field that names another thing is still a part, and a second class judge asks of each public method, and of each field of a type that holds values, whether it belongs to what the class name describes. Both second judges run Sonnet at low effort and answer only the unnamed part failure, the render joins 2 findings on the same detail into 1, and 3 texts of code-style say where implementations and tests stand. The counts of each body stand in the wording-test records of 2026-12-24.
- Measured on 2026-12-24 on the bodies as built, at 12 calls: the second folder judge finds the 3 target findings in 36 of 36 calls, and on 4 clean folders the first folder judge reports 0 of 48 calls and the second 1 of 48. Neither class judge reports any of 6 clean classes in 72 calls. The bars of stories 5 and 7 are not shown as written: the ordinary folders, the 30 ordinary classes, the held-back cases and the check of the method judge did not run on the final bodies.
- Known gaps of the classes: the join of LessonService; reservePickup of Shipment, 1 of 12 calls; the approval on Vessel; the retry fields of a polling state, which each class judge finds in 0 of 12 calls; and the air shipping rule on Product, which each class judge finds in 5 of 12 calls. The 6 class cases of backlog 193, the pickup of Shipment among them, fail with the released body too and are no loss of this change.
- Known gaps of the folders: the seat choice beside the ticket sale of a cinema, found in 3 of 12 calls; the files of the hive beside topbar/, 0 of 5 suite runs; remote/ beside service/ and the voucher command among the commands of a shop, 0 of 2 suite runs each; the remote insurance check, 2 of 12 calls; the crew and hull checks, 10 of 12 calls and 1 of 4 suite runs; the cart and the voucher, which the judge finds in 12 of 12 calls and the refuter and the verifier drop in 2 of 12; and some ordinary folders.
- Repaired on 2026-12-24 after the first suite of story 8: the first folder judge, the evidence of the second folder judge and the rules of both class judges. Story 8 holds the counts, the closed refuter control and the known gaps.
- Decision: 2026-12-24 — this epic is released as 0.80.1, before the work of epic-release-0-81, which keeps its number 0.81.0. The maintainer rules a patch number here, although `--judges` takes 2 new names, which the version rule counts as a minor version; a reader that reviews at whole scales is not affected. This replaces the order after 0.81.0 of the decision of 2026-12-22. Story 8 holds the results of the 2 suites, the contract row and what is still open. It goes out without the runs that the measure of 2026-12-24 names as not run, so the bar of 3 wrong findings on 60 ordinary folders is not shown for it.
- 2026-12-30 — Dropped, replaced by D526 (a): both judges are released since 0.80.1. What is still wanted stands in the stories 3.20, 8.11 and 8.12 of the initiative one-shot, and backlog 273 holds the review that does not know the conversation.
