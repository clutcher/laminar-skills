---
type: epic
title: "The step engine of the review of any abstraction"
parent: initiative-review-any-abstraction
covers: [CAP-1, CAP-3, CAP-4, CAP-5, CAP-6, CAP-8]
okrs: []
invariants: [INV-1, INV-2, INV-3, INV-4, INV-5, INV-6, INV-7, INV-8, INV-9, INV-10]
sources: [docs/records/decisions.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
refined: true
status: done
---

# The step engine of the review of any abstraction

## Description

Phase 1 rebuilds the engine by D519 and D520, before anything of it is released or run: a check is a declaration of small steps with 1 function that decides, each question stands only in the agent file of an agent of its own on Haiku at low effort, and a run goes stage by stage through files. Stories 13.1 to 13.12 are the building steps A to L of section 9 of the design, and story 13.13 writes new eval documents for UP1. Story 13.14 is the second round on UP1 and the guide (D521). Stories 13.15 to 13.17 give each question its own agent and the smallest answer (D519). Everything is written and nothing is run (D495).

## Outcome

The 4 checks run as declarations on the step engine, another way to ask is another checks folder with no change of the engine, and no old path stands beside the new one.

## Requirements

- **E13-REQ-01 — Words first:** The vocabulary shall hold a row for each new word of the step engine, such as check, step, question, stage, call and answer, before any shipped file uses it, and shall retire the words of the engine that D519 removes.
- **E13-REQ-02 — Rules and settings:** The ruled sentences, the rules on agent bodies and the maintainer settings shall hold the form of the question agents (E13-REQ-30), and no rule of the generic judge body or of the key `laminarCheck`.
- **E13-REQ-03 — Check files:** Each of the checks PF1, UP1, IM1 and IM2 shall be 1 JavaScript file under `R/analyse-abstractions/` with a plain object of its steps, what each step sees, the form of each answer, `needs` and 1 function `decide` that returns nothing for pass, `{ why, cites }` for a finding or `{ consider, cites }` for a question to the writer, and it shall import nothing from the engine. *Replaced in part on 2026-12-25 by E09-REQ-65 (D524): 1 script for each failure holds its checks.*
- **E13-REQ-04 — Questions:** Each of the 10 questions shall stand in the agent file of its own, on Haiku at low effort with no tools, and its first line shall be the question (E13-REQ-30).
- **E13-REQ-05 — UP1 by 1 choice:** UP1 shall first ask which 1 choice the list of inner abstractions makes and what each is for in the terms of that choice, then which are for the same part, so that a lone detail beside other parts is a finding (D520).
- **E13-REQ-06 — PF1 blind prediction:** PF1 shall ask what the name alone predicts in a step that does not see the internals, and compare the internals with that answer in a later step.
- **E13-REQ-07 — Loader and answer form:** WHEN a checks folder is read, the loader shall refuse an unknown key, an unknown field of `sees`, a cycle and more than 3 stages, and a script shall check each answer against its declared form, with each number inside its `of` and `eachOnce` held. *Extended on 2026-12-25 by E09-REQ-65, E09-REQ-68 and E09-REQ-69 (D524).*
- **E13-REQ-08 — Stage files:** The calls of a stage shall be written to a stage file that 1 thin workflow runs, so the session passes only paths and types no message and no answer, and 1 module alone shall write the stage file and read the return.
- **E13-REQ-09 — Answers and sources:** Each answer shall be saved under its call hash, which is taken from the message, the answer form, the model, the effort and the text of the agent file of the question, and `plan`, `next` and `results` shall stop where the hash of a source differs.
- **E13-REQ-10 — Extraction through stages:** The extraction shall run as a stage file through the same workflow, with the extractor schema in a script. *Replaced on 2026-12-24 by epic extraction-by-scripts (D523): the text stages run through the same workflow, and no extractor schema stands.*
- **E13-REQ-11 — Fields, messages and calls:** A step shall get exactly the fields of its `sees`, printed by the 3 print rules of the design, a pair below `needs` or partial under `wholeOnly` shall not be asked, narrowings and `--under` shall hold as before, and equal questions shall share 1 call.
- **E13-REQ-12 — Cost plan:** `plan` shall print the calls and dollars of every stage and start nothing, a step with `when` shall count in full, and a stage with more than 500 calls shall be refused.
- **E13-REQ-13 — Guide lines:** The guide shall hold the first line of each question byte for byte and the terms of UP1 of section 8 of the design, and use no pair such as 2 addresses as an example of right or wrong.
- **E13-REQ-14 — Rules checks:** The rules checks of the guide records, the quotes, the body form, the ruled sentences and the wording-test records shall read the check files and the questions, and hold 1 wording-test record for each question, which names its agent file (E13-REQ-33). *Extended on 2026-12-25 by E09-REQ-70 (D524).*
- **E13-REQ-15 — Results:** `results` shall run `decide`, list a check with an unanswered step as not judged and never as a pass, give 1 finding for 1 problem across checks, join the findings of a check with `joinsFindings`, and write `results.json`, `findings.json` with the new key `joinedAbstractionIds`, and `report.md`.
- **E13-REQ-16 — Report lines:** Each finding shall name the failure, the abstraction with its path, 1 sentence and the source lines that the script copies by number, decided findings shall match the id or a joined id, and the report shall keep the line that says what blocks (D516 e).
- **E13-REQ-17 — 5 commands:** The runner shall hold exactly the commands `outline`, `abstractions`, `plan`, `next` and `results`, and `next` shall start a stage only after `next --approved` recorded the yes of the user on that plan.
- **E13-REQ-18 — Skill and plugin:** The skill files, the hook text and both plugin manifests shall name the 5 commands and the agents of the questions (E13-REQ-30), and no file of the 4 judge agents shall remain.
- **E13-REQ-19 — Graders:** The graders shall compare the `Details` of a UP1 line as a set with `cites` with the verdict wrong details, count a check that is not judged as missed and as a flip where another run judged it, count flips per check and per step on closed fields, and read stage costs from the call labels.
- **E13-REQ-20 — Eval lines:** Each expected and forbidden line shall quote only sentences that a question holds, 1 decision in 2 places shall be 1 line with both ids, IM1 shall have a line with 2 different values, and no line shall stand on a pair such as 2 addresses of an order.
- **E13-REQ-21 — Held-out files:** The held-out files shall be changed by an agent that writes no prompt, and no builder of a prompt shall open them.
- **E13-REQ-22 — Fake run:** The fake run shall run the stages of the shipped checks and a fake stage of each of the 3 other setups of section 5 of the design.
- **E13-REQ-23 — New UP1 documents:** New fictional eval documents shall hold UP1 failures in which several inner abstractions are details of 1 unnamed part, each with a clean twin, lone details with clean twins, and 1 checkout list of roles (a controller, a service and 2 repositories of different subjects) as an expected line (D518 c, D520).
- **E13-REQ-24 — Blind cases:** Some of these cases shall be written by an author who has not seen the questions, the check files, the design or the architecture, and the maintainer shall give the verdict on each list, pass or the details and their part, before any run.
- **E13-REQ-25 — Named details:** An expected UP1 line shall name its details and its missing part, and count only where the details are right; no line shall stand on a borderline pair such as 2 addresses (D520) or on an email after a cancel.
- **E13-REQ-26 — Second round of UP1 (D521):** UP1 shall ask 4 small questions in 2 stages, `whatEachIsFor`, `whichAreUsedAsOneThing` and `whichKindTheNameSays` in stage 1 and `whichBelongToTheSamePart` in stage 2; the guide shall hold the failure question of each in the order purposes, which-are-used-as-one-thing, which-kind-the-name-says, parts; and a new eval document with a held-out part shall measure the rules of D521, its verdicts given by the maintainer.
- **E13-REQ-27 — 3 results (D522):** `decide` shall return nothing for pass, `{ why, cites }` for a finding or `{ consider, cites }` for a question to the writer, and `results` shall keep the questions apart from the findings in `results.json`, `findings.json` and the section `To consider` of the report, where a question is no finding and never blocks.
- **E13-REQ-28 — Owner of a decision and of data (D522):** IM1 shall ask `whereElseItIsDecided` and then `whoDecidesIt`, IM2 `whoWritesTheSameData` and then `whoChangesItWithoutTheOwner`, the second step only where the first finds 2 or more together; each writer shall show every distinct stated text of its writes, and as `asks` its `calls` and `depends` relations to the abstraction itself, to another writer, to each abstraction that encloses the data at any depth or to an abstraction that writes the data, without a `depends` relation to an abstraction that the writer writes or that encloses what it writes; an abstraction and a part of it shall count as 1 decider and as 1 writer, which is the part, and 2 parts of 1 whole as 2.
- **E13-REQ-29 — Smallest answer:** Each question shall return the answer of the table *The smallest answer of each question* of the design, 1 fixed word where 1 word answers it, so `found` of PF1, `kind` of UP1 and `writes` and `how` of IM2 leave the answer forms and the questions, `choice` takes 8 words and `isFor` 5, and every `decide`, `when` and `sees` stays as it is (D519).
- **E13-REQ-30 — 1 agent per question:** Each question shall stand in 1 place only, its agent file under `plugins/laminar/agents/abstraction-review/`, in `find-abstractions/` or in `analyse-abstractions/<failure>/`, named `abstraction-review-<question>`, on Haiku at low effort with no tools, listed in `plugins/laminar/.claude-plugin/plugin.json`, whose text is the shared frame and then the question (D519). *Replaced in part on 2026-12-25 by E09-REQ-65 and E09-REQ-70 (D524): the file name starts with the id, in folders of the group and the failure.*
- **E13-REQ-31 — 1 frame:** Every agent file of a question shall start with the same frame, and the agents of another checks folder shall be written by hand as copies of the shipped ones into `.claude/agents/` of the session folder as `ab-arm-<name of the checks folder>-<question>`.
- **E13-REQ-32 — Rules check of the agents:** IF an agent file does not start with the frame, a name stands twice, a step or a text question has no agent, an agent has no user, or `plugin.json` differs from the files, THEN the rules check `question-agents` shall report a defect.
- **E13-REQ-33 — Wording test per question:** WHEN a question changes, the commit gate shall ask for 1 wording-test record that names the agent file of that question with its hashes, and for no record of another question.
- **E13-REQ-34 — Agent of a step:** A step shall name only its question, the engine shall derive the agent type and the agent file from it in 1 module, and the message shall hold only the text under review, with no question and no heading; `answerer.md` and every mention of it shall be gone.
- **E13-REQ-35 — Another checks folder:** WHEN `plan` gets a checks folder that is not the shipped one, it shall take the agents from `.claude/agents/` of the folder where the command runs, never from the repository under review, and keep that path in `plan.json`; IF the agent file of a question is missing, THEN `plan`, `next` and `results` shall stop, name that file, and say in plain words that the plugin must be installed again, or that the agents of the given checks folder must be written first, and that a new session must start.
- **E13-REQ-36 — Hash and cost of a call:** The call hash and the plan hash shall cover the whole agent file of the question, and the cost plan shall take the averages of the cache probe: 1,130 tokens written, 620 output and 1,740 read from the cache for each question call.

## Story Coverage Matrix

| Story | Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **13.1** | The words, rules and settings of the step engine | E13-REQ-01, E13-REQ-02 | INV-1, INV-7 | none |
| **13.2** | The check files, the questions and the answering agent | E13-REQ-03, E13-REQ-04, E13-REQ-05, E13-REQ-06 | INV-5, INV-6, INV-7, INV-8, INV-9 | none |
| **13.3** | The loader of the checks and the answer form | E13-REQ-07 | INV-9 | none |
| **13.4** | The passing of the stages, and the extraction | E13-REQ-08, E13-REQ-09, E13-REQ-10 | INV-3, INV-4, INV-10 | none |
| **13.5** | The fields, the messages, the calls and the cost | E13-REQ-11, E13-REQ-12 | INV-4, INV-9 | none |
| **13.6** | The guide on the question lines of the checks | E13-REQ-13 | INV-7, INV-8 | none |
| **13.7** | The rules checks on check files and questions | E13-REQ-14 | INV-7 | none |
| **13.8** | The results and the report of the step engine | E13-REQ-15, E13-REQ-16 | INV-4, INV-5, INV-6 | none |
| **13.9** | The 5 commands and the skill files of the step engine | E13-REQ-17, E13-REQ-18 | INV-5, INV-6, INV-10 | none |
| **13.10** | The graders of the step engine | E13-REQ-19 | INV-5, INV-6 | none |
| **13.11** | The eval lines of the step engine | E13-REQ-20, E13-REQ-21 | INV-1, INV-2, INV-7 | none |
| **13.12** | The fake run of the step engine | E13-REQ-22 | INV-10 | none |
| **13.13** | The new eval documents of Unnamed Part Failure | E13-REQ-23, E13-REQ-24, E13-REQ-25 | INV-1, INV-2, INV-5, INV-7 | none |
| **13.14** | The second round on Unnamed Part Failure and the guide | E13-REQ-26, E13-REQ-27, E13-REQ-28 | INV-1, INV-2, INV-5, INV-7, INV-8 | none |
| **13.15** | The smallest answer of each question | E13-REQ-29 | INV-5, INV-6, INV-7 | none |
| **13.16** | An agent for each question | E13-REQ-30, E13-REQ-31, E13-REQ-32, E13-REQ-33 | INV-1, INV-6, INV-7 | none |
| **13.17** | The engine asks the agent of each question | E13-REQ-34, E13-REQ-35, E13-REQ-36 | INV-6, INV-10, INV-12 | none |

## Done when

- Each story stands written with its tests, and each requirement above is read against its files; nothing is run (D495).
- No engine module names a check, and no old judge file, old workflow or `requires` expression stands in the engine.

## Boundaries

- Non-goal: loops, steps that create steps, votes, a second try because of the content of an answer, a language for conditions, more than 3 stages, the checks UP2 and UP3, and a business or technical label in the shipped setup.
- Non-goal: a change of the code review (INV-10), and any run.
- Order: waves 1 to 6 are A; B, C, D; E, F, G; H; I, J; K, L. Steps of 1 wave share no file and may run at once.
- Between waves 2 and 5 the tree does not work, so the main session commits after wave 6, split by concern.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine
- design — .workspace/reports/2026-12-24-winston-step-engine.md
- source — docs/records/decisions.md, D495, D518, D519, D520, D521, D522

## Notes

- Decision: 2026-12-24 — the epic is sliced from D519 and D520 by the building order of the design; it replaces the results of stories of the epics 7, 3, 4, 5, 6, 8, 2, 11 and 12, and each of those stories holds a note that names its replacement.
- Decision: 2026-12-24 — the UP1 sentence is a diagnosis and no fix (story 13.2); the `question` of a check is the book's and is shown in the report, and the guide holds it beside the lines of the questions; D518 (a) is met by the purposes and groups; the line on what blocks stays (story 13.8).
- Decision: 2026-12-24 — story 13.6 covers `decisions-and-data.md`.
- Decision: 2026-12-24 — D522 adds the third result, the question to the writer, and the second step of IM1 and IM2; story 13.14 takes it as E13-REQ-27 and E13-REQ-28.
- Decision: 2026-12-24 — each question gets an agent of its own by the changed D519, before phase 2; stories 13.15, 13.16 and 13.17 build it in this order. The paid comparison of the message, the answer form and the own agent is no gate and may run in phase 2 as an optional measure.
- Decision: 2026-12-25 — by D522: no finding of any check blocks and none carries a severity, so the last clause of E13-REQ-16 is void. The key `blocks` and the line of the report on what blocks are removed.
- Risk: a wrong early answer goes down the chain of steps, and a split can be too fine; UP1 as 1 question is the first setup that story 10.24 compares.
- Risk: UP1 can invent wider parts in a long flat list, so only the clean eval lines show it.
- Decision: 2026-12-25 — by D521 (f): UP1 asks 5 other questions, `which-a-reader-remembers-as-one`, `which-a-reader-would-not-look-for`, `under-which-entry-each-stands`, `whether-another-system-sends-it` and `whether-name-is-the-smaller-thing`, and a script reports what 2 of the first 3 agree on. The 4 questions of UP1 that this file names are gone, and their agent files with them; the text above stays as it was written.
- Decision: 2026-12-25 — by D524 and D521 (z): the stories 10.30 and 10.32 to 10.35 of epic test-evaluate-fix give a class 2 lists, make 1 script for each failure, give each question its own id and build 5 empty slots. The stories of this epic stay as they were written.
- Decision: 2026-12-25 — by D522 (a): where several places state 1 decision with the same answer and nobody is named, IM1 passes and does not ask the writer.
- 2026-12-30 — closed by D526 (b): the engine is released with 0.80.3, which is its proof.
