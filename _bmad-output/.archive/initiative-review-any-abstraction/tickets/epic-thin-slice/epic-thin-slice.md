---
type: epic
title: "Prediction Failure end to end on the smaller engine"
parent: initiative-review-any-abstraction
covers: [CAP-1, CAP-2, CAP-3, CAP-4, CAP-5]
okrs: []
invariants: [INV-1, INV-2, INV-3, INV-4, INV-5, INV-6, INV-7, INV-8, INV-9, INV-10]
sources: [docs/records/decisions.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
refined: true
status: done
---

# Prediction Failure end to end on the smaller engine

## Description

Phase 1 rewrites, for the smaller engine of D498, D501, D503 and D508 to D511, what the first pass of phase 1 wrote for the old engine, and writes only: the texts, the agent body, the scripts and their tests, with no run (D495). It builds, in the order of work of the architecture: the vocabulary rows, the settings and the generic body form; the abstraction record, the type list and the abstractions file; the parser of the `requires` expression; the reader of the `laminarCheck` declaration; the sent pieces, the match and the message builder; the judge plan and the cost plan; the Prediction Failure judge PF1 on Haiku; the judge workflow; the removal of the verify stage; the results step with its script checks; the findings file and the report; the grade of the judge results in the skill `run-eval`; and, last, the way in from a code run. The eval documents (story 6) and the sort of today's rules into 3 layers (story 16) stay as written. The extraction of E02, the other 3 judges of E03, the eval lines and measures of E04 and the interface of E05 are written in their own epics. No paid run happens before phase 2, and no pilot runs before it (D495).

## Outcome

The maintainer can read the files of the smaller engine for 1 check end to end: the abstraction form, the declaration and its parser, the match and the message, the plan, the PF1 judge, the workflow, the results step with its script checks, the report and the grade.

## Requirements

- **E01-REQ-01 — Eval documents:** The eval documents shall be fictional shop documents in the templates of the architect of BMad, at least 1 per template, with planted Prediction Failures, the forms the book calls simple and a held-out part that no tuning reads.
- **E01-REQ-02 — Abstraction form:** Each abstractions file shall hold 2 lists, the abstractions and the relations, in version 2; each abstraction shall hold its id, name, type, boundary, contents, decision, parent, change mark, change text, partial mark, source word and source places, and no kind, no users field and no siblings field; each relation shall hold its 2 ends, its type, its evidence `stated` and its span (D503, AD-2).
- **E01-REQ-03 — Quoted text:** IF a name, boundary, contents, decision or relation span of an abstraction does not stand word for word in its cited lines, THEN the abstractions check shall refuse it with its reason.
- **E01-REQ-04 — Stable abstraction id:** WHEN 1 document is read twice, the id of each abstraction, which is its tree and its name path, shall be the same in both runs, and an empty name segment shall take `generic-abstraction` (AD-4).
- **E01-REQ-05 — Generic body form:** The rules of form of agent bodies in `.claude/rules/agent-bodies.md` shall hold the generic judge body form of AD-22 with 1 shared block, no Read step and no confidence rule, and the rules checks shall cover the folder of the generic judges. *Replaced on 2026-12-24 by story 13.1 (D519).*
- **E01-REQ-06 — Check declaration:** The declaration of each check shall stand in the frontmatter key `laminarCheck` of its judge file, and a script shall read its id, failure, question, guide sentence, types, sends and requires from there, and refuse an unknown key, an unknown type, an unknown piece and a `requires` expression that does not parse (D501, D511). *Replaced on 2026-12-24 by story 13.2 and 13.3 (D519).*
- **E01-REQ-07 — Match by types and requires:** WHEN the plan runs, it shall send a judge only an abstraction of its types, not removed, not left out by a narrowing, whose sent pieces make its `requires` expression true, with exactly 1 abstraction per call (D498, D511). *Replaced on 2026-12-24 by story 13.5 (D519).*
- **E01-REQ-08 — Absence is no defect (INV-9):** IF an abstraction is not of the types of a judge, or its sent data does not make the `requires` expression true, THEN the plan shall send that abstraction to no call of that judge and list the pair as unsent with its reason. *Replaced on 2026-12-24 by story 13.5 (D519).*
- **E01-REQ-09 — Cost plan of 2 stages:** The cost plan shall count the extract and judge stages with the starting averages of Haiku, name each source of an average in a comment, and say filtered only where a filter was passed. *Replaced on 2026-12-24 by story 13.5 (D519).*
- **E01-REQ-10 — Judge workflow:** IF a judge return holds a key outside its schema, THEN the judge workflow shall refuse the return; the workflow shall start 1 call per pair of the plan with the model and effort that the plan writes for it, and keep no map of default models. *Replaced on 2026-12-24 by story 13.4 (D519).*
- **E01-REQ-11 — Place checks of a result:** IF the quoted text of a fail result does not stand in the source at its place, or its place lies outside the line ranges the message printed, THEN the results step shall drop the result with its reason. *Replaced on 2026-12-24 by story 13.8 (D519).*
- **E01-REQ-12 — No fix in a why:** IF the why of a result holds more than 25 words, a name that the message does not hold or a fix word of the closed list, THEN the results step shall drop the result with its reason. *Replaced on 2026-12-24 by story 13.3 and 13.8 (D519).*
- **E01-REQ-13 — Findings file and report:** The findings file shall name for each fail result its failure, abstraction, place, check id and why, and hold no field for a fix; the report shall print the fail results, the decided findings, the pairs left out by a narrowing and the checks not asked (INV-5, INV-6). *Replaced on 2026-12-24 by story 13.8 (D519).*
- **E01-REQ-14 — Grader:** The grader of the skill `run-eval` shall report each expected line of an eval document as kept where its pair has a fail result in that run and each forbidden line as hit where its pair has a fail result, by abstraction id and check id, and the integrity pass shall fail an expected line that no check can raise. *Replaced on 2026-12-24 by story 13.10 (D519).*
- **E01-REQ-17 — Layers of today's rules:** Each rule of today's code judges shall be sorted into the laminar layer or the code-convention layer with its book sentence.
- **E01-REQ-19 — Way in from a code run:** WHEN a prepared run folder of the code review is given, the code-run way in shall write the abstractions file in the new form with the type `generic-abstraction`, outside the release gate.
- **E01-REQ-20 — Vocabulary first:** Each new word of the smaller engine shall have its row in the vocabulary before any shipped file uses it, and each retired word of the old engine shall be marked retired for this engine.
- **E01-REQ-22 — Words that stay with the code review:** The vocabulary shall change the rows relation, possible finding and item so that they say they stay words of the code review beside the new sense of the abstractions file.
- **E01-REQ-23 — Behaviour fields and ruled sentences:** `laminarCheck` shall stand in `behaviourFields` of `.claude/maintainer-settings.json` so the commit gate hashes it, and `ruled-sentences.md` shall hold no entry of the generic refuter or verifier. *Replaced on 2026-12-24 by story 13.1 (D519).*
- **E01-REQ-24 — Type list:** The field `type` shall take `generic-abstraction` or a scale value of the closed list of the book, a script shall set it and an agent shall never set it, and the abstractions step shall refuse an unknown type or an unknown key and name it (D503).
- **E01-REQ-25 — Abstractions file as a source:** WHEN `abstractions --abstractions` is given a hand-written abstractions file, the step shall read it as a source through the same checks, and `PartialMarks` and `StatedTextMatch` shall stand under `scripts/abstractions/`.
- **E01-REQ-26 — Parser forms:** The parser of the `requires` expression shall be written in Node with no dependency, shall read only standard CEL forms, field paths, `&&`, `||`, `!`, brackets, `has(path)` and `size(path)` with a comparison, and shall evaluate them over the sent pieces (D508). *Replaced on 2026-12-24 by story 13.3 (D519).*
- **E01-REQ-27 — Parser refusals:** IF an expression holds a form outside the subset, a path that is no piece of the table, or a bare field path where a boolean is needed, THEN the parser shall refuse it and name the form, and each form and each refusal shall have a test. *Replaced on 2026-12-24 by story 13.3 (D519).*
- **E01-REQ-28 — Rules checks read the key:** The rules checks of the checklist that read judge files, the quote check of `question`, the body form and the vocabulary, shall read the key `laminarCheck`, and each field and each refusal of the reader shall have a fixture judge file. *Replaced on 2026-12-24 by story 13.7 (D519).*
- **E01-REQ-29 — Sent pieces:** The sent pieces script shall build for an abstraction the pieces of the piece table, the abstraction, its parent, its children, the decision index and the writers, and a removed abstraction shall stand in none of them. *Replaced on 2026-12-24 by story 13.5 (D519).*
- **E01-REQ-30 — Message:** WHEN a message is built, it shall hold exactly the pieces of `sends` that exist, in a fixed order and form, inline, with the `question` of the declaration printed as its line 2, and 2 plans of 1 abstractions file shall give equal messages byte for byte, each with its hash (D511, D508). *Replaced on 2026-12-24 by story 13.5 (D519).*
- **E01-REQ-31 — Judge plan:** The judge plan shall hold 1 call per pair with its message file, no leaf grouping (D498), version 2 and the fingerprint of the run; it shall read the model and effort of each call from the agent file and refuse to run before the coverage files exist. *Replaced on 2026-12-24 by story 13.5 (D519).*
- **E01-REQ-32 — Price rows:** The copied price rows of the cost plan shall equal the table of the code review, and a test shall keep them equal (AD-1).
- **E01-REQ-33 — PF1 body:** The body of the PF1 judge shall follow the form of AD-22 in 4 sections, ask the book's question of the name against what the abstraction states with the prediction slot before the found slot, judge a partial abstraction only on whether a stated added part fits the name, and name no direction and no fix. *Replaced on 2026-12-24 by story 13.2 (D519).*
- **E01-REQ-34 — PF1 declaration:** The PF1 judge file shall declare `laminarCheck` with the id PF1, the type `generic-abstraction`, `sends` of the abstraction, its parent and its children, and the `requires` expression of AD-7, shall set Haiku at low effort and no tools, and no larger model unless its own measure fails (D498, D503). *Replaced on 2026-12-24 by story 13.2 (D519).*
- **E01-REQ-35 — Verify stage removed:** The refuter and verifier agent files, the verify workflow, the fold and numbering of possible findings and the files of the verify stage shall be removed from the engine, with no change to a file of the code review (D501, INV-10).
- **E01-REQ-36 — Answer checks:** The results step shall refuse a return whose key is outside the output form of its check, whose result disagrees with its evidence by the rule of its check, or whose evidence names an id that the message did not print, and shall list each drop with its reason. *Replaced on 2026-12-24 by story 13.3 and 13.8 (D519).*
- **E01-REQ-37 — Results file:** The results file shall hold 1 judge result for every pair the plan sent and the checks kept, pass and fail, with the evidence slots, the message hash and the judge hash, model and effort, beside the lists `unsent` and `dropped`, and the step shall stop where the plan fingerprint differs. *Replaced on 2026-12-24 by story 13.8 (D519).*
- **E01-REQ-38 — Decided findings:** A fail result that matches an entry of the file of decided findings by check id, abstraction id and scope shall stand in its own section of the report and of the findings file, never dropped and never lowered (D465).
- **E01-REQ-39 — Drop counts:** The grade shall count each fail whose why or place names a part that the document does not state, count the dropped returns by reason beside it, and report the share of unsent pairs per judge (OKR-3 reading). *Replaced on 2026-12-24 by story 13.10 (D519).*

## Story Coverage Matrix

| Story | Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **7.6** | The eval documents in the architect templates with planted failures | E01-REQ-01 | INV-1, INV-2, INV-7 | none |
| **7.16** | The sort of the rules of today's code judges into the 3 layers | E01-REQ-17 | INV-7, INV-10 | OKR-12 |
| **7.17** | The vocabulary rows, the maintainer settings and the generic body form of the smaller engine | E01-REQ-05, E01-REQ-20, E01-REQ-22, E01-REQ-23 | INV-7, INV-8 | none |
| **7.18** | The abstraction record, the type list and the abstractions file | E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-24, E01-REQ-25 | INV-3, INV-4, INV-9 | none |
| **7.19** | The parser of the requires expression, a subset of CEL | E01-REQ-26, E01-REQ-27 | INV-9 | none |
| **7.20** | The reader of the laminarCheck declaration | E01-REQ-06, E01-REQ-28 | INV-8, INV-9 | none |
| **7.21** | The sent pieces, the match with unsent and the message builder | E01-REQ-07, E01-REQ-08, E01-REQ-29, E01-REQ-30 | INV-4, INV-9 | none |
| **7.22** | The judge plan and the cost plan of 2 stages | E01-REQ-09, E01-REQ-31, E01-REQ-32 | INV-12 | none |
| **7.23** | The Prediction Failure judge PF1 on Haiku | E01-REQ-33, E01-REQ-34 | INV-5, INV-6, INV-7, INV-8, INV-9 | none |
| **7.24** | The judge workflow for 1 call per pair on Haiku | E01-REQ-10 | INV-6, INV-10 | none |
| **7.25** | The removal of the verify stage | E01-REQ-35 | INV-10 | none |
| **7.26** | The results step and its script checks | E01-REQ-11, E01-REQ-12, E01-REQ-36, E01-REQ-37, E01-REQ-38 | INV-4, INV-5, INV-6 | none |
| **7.27** | The findings file and the report of the fail results | E01-REQ-13 | INV-5, INV-6 | none |
| **7.28** | The grade of the judge results in the skill run-eval | E01-REQ-14, E01-REQ-39 | INV-5 | none |
| **7.29** | The code-run way in in the new form | E01-REQ-19 | INV-10 | none |

## Done when

- Each story of this epic stands written, each unit test stands written and is not run in phase 1 (D495), and each requirement above is read against its files.
- No file of the verify stage, of the old item form or of the check record stands in the engine, and no file of the code review is changed (INV-10).
- No paid run, eval run, fake run, unit test run, build, checklist run, wording-test record or review of the code is part of this epic; story 10.1 runs the free ones (D495).

## Boundaries

- Non-goal: the code review and its judges stay unchanged (D474, INV-10); the engine stands beside the code review (AD-1, D474).
- Non-goal: the 4 other judges, the full part forms of the extractor, the guide and the hook.
- Non-goal: every run: the graded runs (E01-REQ-18), the paid half of the migration test and the spend rule of E01-REQ-21 moved to epic E09.
- Touch point: the 2 file helpers of the code review that the engine imports by relative path, read only; owner: the code review. The 3 price rows are copied, never imported (D474).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices, E01
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The thin slice E01
- source — docs/records/decisions.md, D426, D427, D432, D465, D467, D474, D492, D493, D495, D501, D511

## Notes

- Decision: 2026-12-10 — the epic is the cut of the PRD map E01, and it draws its stories from the earlier epics abstraction-model, generic-judges (the Prediction Failure judge and the run) and eval-documents.
- Decision: 2026-12-16 — the stories follow the 12 stories of the architecture in its build order, with the vocabulary story added first and the sort story (D465) added before the migration test. The earlier story of the Prediction Failure judge is folded into the story of the rules of form and the check record, and the earlier story of the thin coverage report is folded into the extractor story, so each is dropped with a Dropped line.
- Decision: 2026-12-16 — the eval cases of today's method judge are never used to tune the generic judge; they stay held out for the judge split (D335, D465).
- Decision: 2026-12-16 — the rulings on the thin slice hold: check ids (D492), the needs of the Prediction Failure check (D511), 3 layers of rules (D465), narrowing only (D465), rules of form for generic bodies (D492), eval documents in the architect templates (D467), the data lines in the judge body and the model set by the plan (D498, D511), no screen, verifier on Opus, no fix field and coverage by script (D427, D501), the Workflow tool as a thin layer (D474), the skill names (D432) the new engine (D474), the 5 settled disagreements (D493), and the gate of 2 of 3 graded runs and the builder's forms (D467).
- Decision: 2026-12-17 — D495 splits the plan into 2 phases. The graded runs (story 4, with E01-REQ-18 and E01-REQ-21) moved to epic E09 as story 10.4. The paid half of the migration test moved to epic E09 as story 10.7, and story 10 of this epic keeps only the way in. Each wording-test record, each fake run, the integrity pass and the run of the checklist moved to epic E09. The OKRs of this epic are read by epic E09, so this epic lists none.
- Decision: 2026-12-17 — D493 rules every design detail that D467 left to the builder: the item form and the kind list (AD-2, AD-3), the item id (AD-4), the extractor batches and the return (AD-5), the change and partial marks (AD-6), the check record and its data lines (AD-7), the input names and the match (AD-8), the merge (AD-11), the narrowing line (AD-13) and the interface (AD-14). The architecture holds each ruling, and the builder of a story builds on it and decides none of them.
- Decision: 2026-12-17 — check ids carry a 2-letter failure marker (D492): the Prediction Failure check is PF1, and the checks of E03 are IM1, IM2, WM1, CF1 and UP1, each with its own judge file. The code review keeps its own P1 to P4 performance checks.
- Decision: 2026-12-17 — D495: phase 1 runs nothing. The builder writes the unit tests, the bodies and the prose so that they read as working, and runs no test, build, checklist, fake run, eval or laminar review; story 10.1 of epic E09 runs the free ones, and the main session stops for the review of the maintainer before phase 2 starts.
- Decision: 2026-12-17 — the OKR bands are ruled by D510 and the compare of plan estimates with measured cost per stage by D510; epic E09 reads both on its runs (see its notes).
- Decision: 2026-12-17 — the item kinds that already have rows or senses in the vocabulary stay apart by 1 new row, item kind, whose identifier column lists the 15 forms (AD-3, D493).
- Decision: 2026-12-18 — the smaller engine (D498, D501, D503 and D508 to D511) rewrites what phase 1 wrote: the stories of the first pass whose files are slimmed or dropped by the keep, slim, drop and new tables of the architecture are replaced by the stories 17 to 29, and the first-pass stories are marked dropped with the ruling that replaces them; the stories 6 and 16 stay as written. Requirements keep their id where their meaning stays and change their text where the engine changes; E01-REQ-15 and E01-REQ-16 move to epic E02; E01-REQ-18 and E01-REQ-21 stay in epic E09.
- Decision: 2026-12-18 — the epic is no paid pilot any more: D495 rules that no pilot runs before the test phase, so the epic is the write of the core of the engine for the check PF1, and its graded runs are read in epic E09.
- Decision: 2026-12-18 — every agent of the engine runs on Haiku at low effort (D498); the judges answer pass or fail only (D511); each call judges 1 abstraction (D498); no refuter, no verifier and no vote stand after a judge (D501); the declaration of a check stands in its frontmatter (D501, D511, D508).
- Retired: E01-REQ-15 — Extractor invents no owner or name, moved to epic E02 as E02-REQ-17 to E02-REQ-22, because the extraction split is written there (AD-5).
- Retired: E01-REQ-16 — Coverage by script, moved to epic E02 as E02-REQ-18, where the coverage reads abstractions and relations.
- Decision: 2026-12-24 — D519 and D520: the engine that this epic describes is rebuilt by epic step-engine: a check is a declaration of steps with 1 function that decides, with no `requires` expression, no `sends`, no judge file and no `why` by a judge. A requirement marked as replaced holds only as the record of what phase 1 wrote first.
- 2026-12-30 — closed by D526 (b): released with 0.80.3, which is its proof. The last 7 open tickets are done with a note on the record that falls away, and the goal of clean results on documents stands in epic most-findings-of-a-document-are-right.
