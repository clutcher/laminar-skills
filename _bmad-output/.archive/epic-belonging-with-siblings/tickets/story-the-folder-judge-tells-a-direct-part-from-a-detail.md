---
id: 10
type: story
title: "The folder judge tells a direct part from a detail"
parent: epic-belonging-with-siblings
covers: [REQ-13, REQ-14, REQ-15, REQ-16]
after: [2, 3]
refined: true
hitl: true
risk: high
---

# The folder judge tells a direct part from a detail

## Description

The folder judge finds a child that is about the same thing as its folder and is no direct part of it, such as Cart and Voucher in checkout/, as reliably as a child about another thing. This is an investigation with a stop: it ends with an approach that meets the bar, or with a choice of the maintainer.

## Requirements

- **REQ-13 — Design first:** WHEN the story starts, the architect shall state how the book tells a direct part from a detail that is also about the whole.
- **REQ-13 — Approaches:** The design step shall choose at most 3 approaches that differ in kind, before the first paid call.
- **REQ-13 — Found:** The chosen approach shall find each folder of the target set in at least 10 of 12 calls.
- **REQ-14 — Clean cases:** The chosen approach shall report each clean case in at most 1 of 12 calls.
- **REQ-14 — Clean ordinary folders:** The chosen approach shall report each clean ordinary folder in at most 1 call of its set.
- **REQ-14 — Nothing lost:** No eval line and no ordinary folder that the candidate text finds in most of its calls shall be missed in most calls.
- **REQ-15 — New cases:** WHEN an approach meets the bar, an agent that has not seen the drafts shall write new cases.
- **REQ-15 — Confirmed answers:** The maintainer shall confirm the expected answer of each new case from its tree before any run.
- **REQ-15 — Final check:** The chosen approach shall meet the same bar on the new cases in 1 run.
- **REQ-13 — 1 question:** The belonging question shall stay 1 question in every approach.
- **REQ-13 — No narrow rule:** No approach shall hold a rule on groups, name words, name endings, counts, kinds of class or kinds of folder.
- **REQ-16 — Model and calls:** IF an approach needs another model or a second call, THEN the maintainer shall approve it before it is chosen.
- **REQ-16 — Stop:** IF no approach meets the bar within the limits, THEN the maintainer shall choose between the candidate text with named gaps and today's judge.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-13 Design first | The book, D504 and the target set | WHEN the story starts, the architect shall state how the book tells a direct part from a detail that is also about the whole. | Read of the design result |
| REQ-13 Approaches | The 3 candidates of the Notes | The design step shall choose at most 3 approaches that differ in kind, before the first paid call. | Read of the design result |
| REQ-13 Found | The 10 target cases of the Notes | The chosen approach shall find each folder of the target set in at least 10 of 12 calls. | Stored run results and counts |
| REQ-14 Clean cases | The clean twins and the clean controls of the Notes | The chosen approach shall report each clean case in at most 1 of 12 calls. | Stored run results and counts |
| REQ-14 Clean ordinary folders | The clean folders of the sample of story 3 | The chosen approach shall report each clean ordinary folder in at most 1 call of its set. | Stored run results and counts |
| REQ-14 Nothing lost | The stored results of the candidate text of 2026-12-23 | No eval line and no ordinary folder that the candidate text finds in most of its calls shall be missed in most calls. | Stored run results and counts |
| REQ-15 New cases | New cases that no text was tuned on | WHEN an approach meets the bar, an agent that has not seen the drafts shall write new cases. | Read of the case folders |
| REQ-15 Confirmed answers | The tree of each new case | The maintainer shall confirm the expected answer of each new case from its tree before any run. | Read of the decision and its date |
| REQ-15 Final check | The new cases, 12 calls each | The chosen approach shall meet the same bar on the new cases in 1 run. | Stored run results and counts |
| REQ-13 1 question | The text of each approach | The belonging question shall stay 1 question in every approach. | Read of the text |
| REQ-13 No narrow rule | The text of each approach | No approach shall hold a rule on groups, name words, name endings, counts, kinds of class or kinds of folder. | Read of the text |
| REQ-16 Model and calls | The model, the effort and the calls for each folder | IF an approach needs another model or a second call, THEN the maintainer shall approve it before it is chosen. | Read of the decision and its date |
| REQ-16 Stop | The results of every approach beside both texts | IF no approach meets the bar within the limits, THEN the maintainer shall choose between the candidate text with named gaps and today's judge. | Read of the decision and its date |

Verify: Done when the design result states how the book tells a direct part from a detail and names at most 3 approaches; and either 1 approach finds each of the 10 target cases in 10 or more of 12 calls, reports no clean case and no clean ordinary folder in more than 1 call of its set, misses in most calls no eval line and no ordinary folder that the candidate text finds in most of its calls, and meets the same bar in 1 run on new cases whose answers the maintainer confirmed from the tree before that run; or the stop is reached and the choice of the maintainer between the candidate text with named gaps and today's judge stands in the decisions record; and each paid run stands with its estimate, its go and its measured cost.

## References

- parent — _bmad-output/.archive/epic-belonging-with-siblings/epic-belonging-with-siblings.md, section Requirements
- source — docs/records/decisions.md, D504, D335
- local, not published — .workspace/decisions.md, D119, D128, D129 and D130, whose ids docs/records/decisions.md lists as dropped
- context — .claude/rules/authority.md, sections 7, 8 and 12
- context — .claude/skills/test-agent-wording/SKILL.md
- context — plugins/laminar/evals/README.md, the rows of the target cases
- local, not published — .workspace/evals/review/drafts/belonging-with-siblings/round-2/, the candidate text and the later texts

## Notes

- Result so far: the candidate text of 2026-12-23 finds 14 of 20 real problems in ordinary folders, where today's judge finds 5 of 20, and it reports 0 of 12 clean ordinary folders. It finds 72 of 82 expected eval findings with 0 of 216 wrong reports. Today's judge has 65 of 86 and 12 of 222, on a slightly earlier set of evals, so the 2 rates are close and not exact. It loses 1 finding that today's judge has, the label formats beside their chooser. 3 later wordings each gained some folders and lost others.
- Cause: every judge catches a child that is about another thing, and is unstable on a child that is about the same thing and is no direct part of it, such as Cart and Voucher in checkout/, or the services of a second subject among those of the first.
- The same gap at the scale of the class: in release 0.80.0 no wording fixed the latest scan held inside a shipment as 1 field with a type of its own, and the shape itself was then ruled fine. So the design step first asks of each target whether the shape is a fault by the book, and only then how a judge sees it.
- Target set, case folders under plugins/laminar/evals/review/: `order-and-its-line-beside-facade-service-and-repository`, `cart-and-voucher-beside-the-checkout-service`, `patient-and-ward-beside-the-admission-service`, `flat-folder-of-documents-only` for the printed documents beside the print step, `discounts-beside-their-facade`, `formats-beside-their-chooser`, `solver-services-among-the-services-of-a-crossword`, `two-image-controllers-beside-the-product-controller`, `remote-insurance-check-beside-the-rental-creation-service` and `remote-services-beside-the-service-folder`. The last 2 are the 2 placements of the remote insurance check.
- Clean twins and controls: `order-beside-its-facade-service-and-repository`, `order-and-its-line-in-a-model-folder`, `cart-and-voucher-in-a-model-folder`, `patient-and-ward-in-a-model-folder`, `printed-documents-in-a-folder-beside-the-print-step`, `discounts-in-a-model-folder-beside-a-facade-folder`, `crossword-services-and-solver-services-in-folders-of-their-own`, `insurance-check-and-rental-services-in-folders-by-subject`, `internal-folder-split-into-rental-and-insurance-check` and `portrait-and-framing-at-the-root-of-a-portrait-service`.
- Ground: a call counts as found only where it names every child that the row of the case in the evals README lists and answers no other child as a detail.
- Step 1, at $0, is the work of the architect of BMad with the book open. Its result goes to the maintainer before the first paid call.
- Candidates to weigh, none chosen: (1) a second call that receives only the written parts and not the folder; (2) the kind of declaration of each file, such as an interface, a record or a class, as a fact that the script writes; (3) Opus for this 1 judge, which found an earlier hard folder in 6 of 6 calls where Sonnet found it in 0 of 6. 1 more sentence in the text is no approach.
- Against candidate 1: D335 splits judges by natural question with 1 question for each call. So the second call must ask a question that really ends where the first one stops.
- Against candidate 2: the dropped entry D119 judges belonging by the name of the file against the full path, never by what the file holds, and removes the usage test; D504 allows no rule on a kind of class. The fact may inform the answer and never decide it. The design step says whether D119 has to change, and the maintainer decides that.
- Against candidate 3: the maintainer wants Sonnet at low effort, and D335 makes Sonnet the base model.
- Read with these, dropped entries too: D129, a part is a direct part, 1 level down; D130, which reverses D128, a child that serves 1 part of a folder is a detail of that part.
- Decision: 2026-12-23 — the story and its bar of 10 of 12 calls are approved. The small tests may use fewer calls to drop an approach; only 12 calls show that a bar is met.
- Decision: 2026-12-23 — step 1, the design at $0, has started as 2 separate pieces of work, 1 from the book alone and 1 from the judges and evals, so neither colours the other.
- Decision: 2026-12-23 — the design may weigh another model, a second call or the kind of declaration of a file; none is used without the yes of the maintainer.
- Decision: 2026-12-23 — the maintainer approved the start of this story; paid work stays inside the limit of $135 for the folder work, of which about $127 is spent; small test 1 ran inside it, the third approach, about $3, has no go yet, and no paid work beyond $135 has a go. Replaced by the decision of 2026-12-23 that lifts the limit.
- Decision: 2026-12-23 — the expected answers of the cases below do not change; the reason of each is set here, and the row of each case in the evals README gives it.
- Decision: 2026-12-23 — `formats-beside-their-chooser` is a finding: the chooser stands beside the interface `LabelFormat` and its 5 implementations, and with it there the implementations are details and no direct parts of the folder. The interface with the chooser alone would be fine.
- Decision: 2026-12-23 — `ways-to-calculate-a-pitch-beside-their-interface` and `flat-folder-of-one-tracking-provider-each` are borderline and no longer clean: an interface with its implementations and nothing else in the folder can be read both ways, so a finding is reported and not graded. Decision: 2026-12-24 — a subfolder for the implementations is not the preferred form; both layouts pass.
- Decision: 2026-12-23 — `discounts-beside-their-facade` is a finding, an Unnamed Part Failure only: the facade holds the operations, and the 3 discounts are the model, a part that nothing names.
- Decision: 2026-12-23 — `remote-services-beside-the-service-folder` is a finding: a call to the outside is a service too, so `remote/` is a detail of the part that `service/` names and no direct part of the folder, which is why the 2 folders overlap. The reason is what the code is, never the ending of a class name.
- Decision: 2026-12-23 — a child that alone stands for a narrower thing is that part; once a second child is for the same narrower thing, both are details of it. So `two-image-controllers-beside-the-product-controller` is a finding. The answers of the 3 cases with 1 such child stand in the decision on borderline cases below.
- Decision: 2026-12-23 — belonging is relative to the name of the folder, never to a neighbor. A common word in the names is a hint and never decides.
- Decision: 2026-12-23 — an `order/model` folder with Order and OrderLine is clean. With ShippingMethod and ShippingWindow added it is an Unnamed Part Failure: shipping is a part that nothing names, and the fix is the subfolders order and shipping. The cases are `order-and-its-line-in-a-model-folder` and `shipping-method-and-window-beside-the-order-and-its-line`.
- Decision: 2026-12-23 — with only ShippingMethod added, the folder already starts another part, but the case is borderline, so a finding is reported and not graded. The case is `shipping-method-alone-beside-the-order-and-its-line`.
- Decision: 2026-12-23 — close cases stand as borderline beside a clear pair. `product-controller-and-one-image-controller`, `second-instructor-controller-among-the-controllers-of-a-school` and `second-tank-repository-in-a-large-repositories-folder` are borderline and no longer clean, because the names alone cannot tell whether image, absence or cleaning is an idea of its own.
- Assumption: a borderline case is not graded, so no bar of this story counts it, and `product-controller-and-one-image-controller` leaves the list of clean twins and controls.
- Decision: 2026-12-24 — `subfolder-that-names-a-kind-of-its-parent` is a finding on `hives`, which replaces the clean answer of 2026-12-23: the files of the hive are the details of a part that no folder names, and `topbar/` stands beside them. A finding may name either side, and 3 fixes are right: `topbar/` goes out of `hives/`, `hives/` gets another name and holds `hive/` and `topbar/`, or a technical layer comes first with both inside. The case beside it, `hive-and-topbar-folders-beside-each-other`, is borderline.
- Decision: 2026-12-24 — `voucher-command-arrives-among-the-commands-of-a-shop` is a finding: whether vouchers belong to the orders needs the whole code, but from the folder alone the commands need folders by subject either way, and the added voucher command goes into an order folder or a voucher folder. So the added file is part of the fault in any case, and a finding names it, alone or with the commands on orders.
- Decision: 2026-12-24 — `chooser-arrives-among-the-bindings-of-a-bindery` is a finding on the folder: a class that chooses among implementations, added to a folder that held only the interface and its implementations, makes the implementations details of a part that no name says. A report must involve the added file, and an added file that causes the fault involves it, as the voucher command does, so a finding that names only the older implementations has the right ground.
- Decision: 2026-12-24 — `persistence-folder-beside-the-exhibits-and-the-loans-of-a-museum` is a finding, on either side of the mix: persistence is a technical layer, whatever its name, beside folders by subject. A move out of it may not repeat the fault 1 folder down: a services folder then holds a folder for each subject, and a subject folder with 2 services holds a services folder beside its repository. The cases are `exhibit-and-loan-services-flat-in-a-services-folder` and `loan-services-beside-the-loan-repository`, each with its clean twin.
- Decision: 2026-12-24 — `grading-scales-beside-the-grade-converter` is a finding, and `show-narration-and-projector-in-folders-of-their-own` and `harvest-service-arrives-among-the-services-of-a-vineyard` are clean.
- Decision: 2026-12-24 — `formats-in-a-subfolder-beside-their-chooser`, `ways-to-remind-in-a-subfolder-beside-their-chooser` and `stain-treatments-in-a-folder-beside-their-adviser` are borderline and no longer clean, because the interface may belong in the subfolder too.
- Tuning: the target set has been used to tune texts, so a pass on it proves nothing about new code. The final check of REQ-15 exists for that. A failure on the new cases is reported and never repaired by a new text on the same cases.
- Assumption: at least 6 new cases, 3 with a finding and 3 clean, in domains and languages that the target set does not use.
- Stop: about $4 for each small test, at most 5 small tests. A small test is about 160 Sonnet calls at the measured $0.024 to $0.034 a call with the operator, so $3.84 to $5.44; a second call or Opus costs more for each folder, so state the estimate again for each approach.
- Open question: the total of about $25 rested on $0.015 a call and no longer holds. The new sum is about $32: 5 small tests at about $4 each, a full recheck at about $10 and a final check at about $2. The maintainer sets the new stop. Replaced by the decision of 2026-12-23 that lifts the limit.
- Decision: 2026-12-23 — an interface with only its implementations in a folder is borderline, so a finding is reported and not graded. An interface with its chooser and loose implementations is a finding.
- Open question: do the prediction and unnamed part questions cover encapsulation? A separate investigation asks this. It does not block this story.
- Result of small test 1 of 5: it cost $3.42. The approach of 2 separate calls, 1 for what code and 1 for what work, found Order, Patient, documents and the services of 2 subjects in 2 of 2 calls, Cart and discounts in 1 of 2, and images, formats and both remotes in 0 of 2. It reported a folder in 0 of 14 clean calls and found 3 of 6 real folders that the candidate text misses, so it is below the bar. The approach where the judge draws the tree found only the services of 2 subjects in 2 of 2 calls and images in 1 of 2, and 0 of the 6 real folders, so it is dropped. A third approach is proposed and has no go yet.
- Not decided: whether this total stands beside the stop at $80 of the folder part or inside it. Replaced by the decision of 2026-12-23 that lifts the limit.
- Check beyond the criteria, because the risk is high: an independent reviewer reads the text of the chosen approach for a sentence made for 1 target case, before the final check.
- Run every measurement call from a headless session, which copies no session message into the agents.
- Files: the new cases of the final check go under plugins/laminar/evals/review/ after their run and join the suite. The texts and the counts stay under .workspace/, and story 5 ships the result.
- Before the first paid call, the list of the ordinary folders with a verdict, 20 real problems and 12 clean ones, stands in the ticket of story 3 with who gave each verdict. The 28 other folders of the sample have none here.
- Assumption: found in most calls means 2 or 3 of 3 calls, as story 3 counts a reported folder.
- The 5 held-back cases of story 2 are run in no test of this story.
- Result, 2026-12-24: the story ends with a pair of questions, each asked in a call of its own. The first is the candidate text of 2026-12-23: does each file and each subfolder belong to what the whole path describes? The second asks which choice the inner abstractions make next, what they do or what code they contain, asks of each answer what it is for, and asks whether 1 inner abstraction takes several of the others as 1 thing.
- Count of the pair, with a folder found at half of its calls or more: 50 of 57 folders with a finding and 0 clean folders reported. The second question alone also finds the 3 blind findings in 3 of 3 calls each and reports none of the 3 blind clean folders. The number of clean reports is a lower bound, because only reported folders were reviewed again, by an author who saw the reports.
- Known misses of the pair: `remote-services-beside-the-service-folder`, `voucher-command-arrives-among-the-commands-of-a-shop` and 5 ordinary folders.
- Rounds 4 to 10, dropped: a script that decides from 2 answers on each file, for which no count is recorded; the question whether the reader must invent a name, which finds other folders than the candidate text but fewer; the children read 1 at a time, where every child joins the first whole; the next word of the path, where a loose question fits all; and the path question for an added file, which shows no gain.
- Rounds 11 to 14, dropped: the direct question business or technical, because a name can be read both ways and what stands around it decides, so it reported 7 to 9 clean folders and found the label formats for the wrong reason; a strict rule on a lone inner abstraction, which lost the label formats and the discounts; the menu and the recipe, which found 1 of 13; and new rules for the refuter, which changed nothing after both judges.
- Rounds 15 to 17: the plain reading of names lost findings, and the text with general words was weaker than the candidate text. The question what each answer is for stays, inside the second question. Of the 4 texts of round 17, the chosen one reported no clean folder after the last verdicts, where the question whether 1 inner abstraction overlaps another reported the most clean folders and the text on 1 level found 1 more folder but reported 3 clean ones.
- Verifier, round 15: it keeps 21 of 22 right reports that the refuter had refuted, and 7 of 10 wrong ones. With both, the result is the same as with the judges alone, so the refuter and the verifier do not change for folders. Each item held only 1 finding, so the combination of findings is not tested.
- Decision: 2026-12-24 — technical is what only software developers know, such as layered architecture, patterns and protocols. The finding on the label formats rests on the chooser that takes the formats as 1 thing, and never on a mix of business and technical names.
- Decision: 2026-12-24 — the author closes the search on folders with the known misses above. Cost: about $297.7 for the folder work.
- Open point: the last texts ran 2 or 3 calls for each folder, so the bar of 10 of 12 calls is not shown, and the pair needs a second call for each folder in the shipped review.
- 2026-12-30: left open. Missing: the bar of 10 of 12 calls, which the last texts did not run at 12 calls, or the choice between the candidate text with named gaps and the judge of that day in the decisions record. The story ended with a pair of questions instead; no estimate and go of each paid run stands here.
- 2026-12-30 — Dropped: moved to epic-judges-become-small-questions/story 8.11, by D526 (a).
