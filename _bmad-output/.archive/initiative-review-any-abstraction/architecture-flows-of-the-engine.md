---
title: "Architecture: the flows of the review engine"
type: architecture
status: draft
created: 2026-12-25
updated: 2026-12-29
author: bmad-agent-architect
sources: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, docs/records/decisions.md, plugins/laminar/skills/review/, plugins/laminar/agents/]
---

# Architecture: the flows of the review engine

## Table of Contents

- [How to read this document](#how-to-read-this-document)
- [1. The whole engine, from the input to the report](#1-the-whole-engine-from-the-input-to-the-report)
- [2. The questions that read a text, EA1 to EA8](#2-the-questions-that-read-a-text-ea1-to-ea8)
- [3. The cycle of 1 question](#3-the-cycle-of-1-question)
- [4. UP: unnamed part failure](#4-up-unnamed-part-failure)
- [5. PF: prediction failure](#5-pf-prediction-failure)
- [6. IM: incomplete mental model](#6-im-incomplete-mental-model)
- [7. The form of a finding and of the report](#7-the-form-of-a-finding-and-of-the-report)
- [8. What is built](#8-what-is-built)
- [9. The question on the name is gone](#9-the-question-on-the-name-is-gone)
- [10. Open points](#10-open-points)
- [11. FF: a failure told as success](#11-ff-a-failure-told-as-success)
- [12. LI: 1 request for each item](#12-li-1-request-for-each-item)
- [13. LD: a business rule decided in the wrong part](#13-ld-a-business-rule-decided-in-the-wrong-part)
- [14. The values of a closed set in UP](#14-the-values-of-a-closed-set-in-up)
- [15. What the checks share](#15-what-the-checks-share)
- [16. REST contracts between services](#16-rest-contracts-between-services)
- [17. How a flow is tuned as a whole](#17-how-a-flow-is-tuned-as-a-whole)
- [18. The final test of release 1](#18-the-final-test-of-release-1)
- [19. What release 2 starts from](#19-what-release-2-starts-from)
- [20. The way of the judges](#20-the-way-of-the-judges)
- [21. The flow of a judge check](#21-the-flow-of-a-judge-check)
- [22. All checks with their folder](#22-all-checks-with-their-folder)

## How to read this document

This document shows the engine of the skill `review` as flows, in the state that D524 (aaa) rules. The code review and the small questions run on this 1 engine, and the skill `abstraction-review` is gone. Section 1 shows the whole engine. Sections 2 to 16 show the small questions, and sections 20 and 21 the judges. Section 22 lists every check. Section 17 is the history of the tuning of UP, section 18 the final test of release 1, and section 19 what release 2 starts from. The sections keep their numbers, because other documents name them.

[analysis-unnamed-part-failure.md](analysis-unnamed-part-failure.md) holds all results on UP in 1 place. [architecture-code-review-on-the-new-engine.md](../initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md) holds the records and the reasons of the move, and [architecture-review-any-abstraction.md](architecture-review-any-abstraction.md) the reasons of the small questions. The numbers stand in [analysis-evidence-of-the-questions.md](analysis-evidence-of-the-questions.md).

**No model has run on this engine yet.** Only stored answers and answers written by hand have gone through it. Each measure below comes from the engine before the move, where the small questions had the same texts and the same decisions.

- **`RS/`** is `plugins/laminar/skills/review/scripts/`, and **`AN/`** is `plugins/laminar/skills/review/analyse-abstractions/`.
- **An id names 1 question.** The marker says what the question is for: UP is the unnamed part failure, PF is the prediction failure, IM is the incomplete mental model, FF (Fail Fast) is a failure told as success, LD (Leaked Details) is a business rule decided in the wrong part, LI (Looped I/O) is 1 request for each item, EA means extract abstractions, and CR is an agent of the code review.
- **A check has an id of its own**, which is the marker, a slash and the name of the check in its script, such as `PF/misleadingName` (D524). So an id with a number is always a question. A report or a measure from before 2026-12-26 uses PF1, PF2, UP1, IM1 and IM2 for the 5 older checks.
- **Colors.** Blue is a call of a small question on Haiku. Orange is a call of an agent of the code review on Sonnet or Opus. Gray is a script. White is an input or a file. Red is a finding. Green is every other result. A dashed box is an empty slot: its value is null and it makes no call. A thick red border marks the first branch.
- **Arrows.** A thick arrow is the default, and a dotted arrow is taken only on a request of the user.
- **A stage** is all calls that run at the same time. The next stage starts when all of them have an answer or were asked to their end.
- **State.** *Built* means that the code does it. *Not measured* means that no model answered it in this flow. *Proposal* means that nobody ruled it.
- **Examples.** *Stored* means an answer of a stored run on Haiku. *Invented* means that the example was written by hand and no model gave it.

## 1. The whole engine, from the input to the report

```mermaid
flowchart TB
  R["<b>What the user wants reviewed</b>"]:::i
  B{"<b>Is there code<br/>to review?</b>"}:::b
  R --> B
  D1["<b>1 document,<br/>or a text</b>"]:::i
  D3["<b>An abstractions<br/>file</b>"]:::i
  D2["<b>A folder<br/>of documents</b>"]:::i
  CO["<b>Code</b><br/>a change, files,<br/>a folder, a patch"]:::i
  B -->|"no"| D1 & D3 & D2
  B -->|"yes"| CO
  subgraph SM["Small questions, by failure"]
    T["<b>Read the text</b><br/>EA1 to EA8, 3 stages,<br/>only a document or a text"]:::q
    Y1{"User says yes<br/>to the cost?"}:::s
    Q["<b>36 questions, 8 checks</b><br/>UP, PF, IM, FF, LD, LI<br/>in up to 4 stages"]:::q
    DS["<b>Scripts decide</b><br/>and join findings"]:::s
    O1["<b>report.md</b><br/>findings.json"]:::i
    T --> Y1
    Y1 -->|"yes"| Q --> DS --> O1
  end
  subgraph JU["Judges"]
    Y2{"Over the limit: does<br/>the user say yes?"}:::s
    IO["<b>I/O screen</b><br/>only for code"]:::j
    PS["<b>Presence screen</b><br/>closes checks<br/>with nothing to judge"]:::j
    J["<b>20 judges, 40 checks</b><br/>and 10 checks by script"]:::j
    LC["<b>Script checks<br/>each quoted line</b>"]:::s
    AF["<b>Answer finder</b><br/>on the questions"]:::j
    RF["<b>Refuter</b><br/>on each finding"]:::j
    VF["<b>Verifier</b><br/>on what was refuted"]:::j
    A2["<b>Answer finder again</b><br/>on what was lowered"]:::j
    O2["<b>review.md</b><br/>review-evidence.md,<br/>review.sarif"]:::i
    Y2 -->|"yes, or under<br/>the limit"| IO --> PS -->|"3 of the 20<br/>wait for it"| J --> LC --> AF --> RF --> VF --> A2 --> O2
    IO --> J
  end
  D1 ==>|"default"| T
  D1 -.->|"asks for<br/>the judges"| Y2
  D3 -.->|"says<br/>by failure"| Y1
  D3 ==>|"default"| Y2
  D2 ==>|"always"| Y2
  CO ==>|"default"| Y2
  CO -.->|"says<br/>by failure"| Y1
  classDef i fill:#ffffff,stroke:#5f6368,color:#111111
  classDef s fill:#eceff1,stroke:#5f6368,color:#111111
  classDef q fill:#dbe9ff,stroke:#2f62c9,color:#111111
  classDef j fill:#ffe8cc,stroke:#e37400,color:#111111
  classDef b fill:#ffffff,stroke:#c5221f,stroke-width:4px,color:#111111
```

### The first branch: is there code to review?

The source decides, and not the words of the request (D524 aaa). The command `extract` holds the default in `RS/cli/commands/CommandOptions.mjs`: a source given by `--document` or `--text` asks the small questions, and every other source asks the judges. `run-facts.json` keeps the choice, so the later commands need no word for it. A document that holds code blocks is still a document.

| Source | Default | On request |
|---|---|---|
| 1 Markdown document, or a text in the request | small questions | the judges, by `--by-judges` |
| a folder of documents | judges | none, because the small questions take 1 document at a time, and `extract` stops on `--by-failure` with a folder |
| an abstractions file | judges | the small questions, by `--by-failure` |
| code: a branch, a pull request, a commit, files, a folder, uncommitted files or a patch | judges | the small questions, by `--by-failure` |
| a planned shape, by `plan --shape` | judges | none |

### What the 2 ways do differently

| | Small questions | Judges |
|---|---|---|
| Checks | the 8 of `AN/ChecksByFailure.mjs` | the 50 of `AN/ChecksOfTheCodeReview.mjs`: 40 of a judge and 10 of a script |
| Agents | Haiku at low effort, 1 small question in 1 call | 20 judges on Sonnet, 1 abstraction and 1 or more checks in 1 call |
| Who decides | the script of the failure, from the answers | the judge, and then a script checks each quoted line |
| Before the first question | 3 text stages for a document or a text (section 2) | the I/O screen for code (section 20) |
| Second look | none, because the slots of the run are empty | answer finder, refuter, verifier (section 21) |
| The yes of the user | asked for every run with 1 or more question calls. The text stages before it are only told | asked only above 750 calls or 2.0M new tokens |
| Report | `report.md`, `findings.json` | `review.md`, `review-evidence.md`, `review.sarif` |

**What a document loses by default.** The small questions do not ask Exclude Illegal States, Protect the State and Remove Edge Cases, which the judges ask of a document. They ask 2 more only in part: Fail Fast without the place of the recovery code, and Unnamed Part Failure without the title and without details that only a sentence states. A user gets all of them with the judges. The judges ask Remove Hidden Dependencies of code only, because a script must first find such a dependency in the code.

### The files that both ways share

```mermaid
flowchart TB
  E["<b>extract</b><br/>reads the source"]:::s
  F0["<b>run-facts.json</b><br/>what is reviewed, and<br/>which of the 2 ways"]:::i
  F1["<b>What was read, 1 of 3</b><br/>code-graph.json for code<br/>documents.json for judges<br/>outline.json for questions"]:::i
  P["<b>plan</b><br/>matches checks to<br/>abstractions, counts cost"]:::s
  F2["<b>abstractions.json</b><br/>the things under review<br/><b>enrichments.json</b><br/>what scripts found on them"]:::i
  F3["<b>plan.json</b><br/>what is asked, the cost,<br/>the yes of the user"]:::i
  N["<b>next</b><br/>1 stage at a time"]:::s
  F4["<b>stages/</b> the calls<br/><b>given-files/</b> the code<br/>that a judge reads"]:::i
  W["<b>1 workflow</b><br/>1 agent for each call"]:::q
  F5["<b>answers/</b><br/>1 file for each call"]:::i
  RS["<b>results</b><br/>decides, joins, reports"]:::s
  F6["<b>results.json</b><br/>every result with<br/>the answers behind it"]:::i
  O["<b>The report</b><br/>report.md or review.md"]:::i
  E --> F0 & F1
  F0 & F1 --> P
  P --> F2 & F3
  F2 & F3 --> N
  N -->|"writes"| F4 --> W
  W -->|"returns"| N
  N -->|"saves"| F5
  F5 -->|"no stage is left"| RS
  RS --> F6 --> O
  classDef i fill:#ffffff,stroke:#5f6368,color:#111111
  classDef s fill:#eceff1,stroke:#5f6368,color:#111111
  classDef q fill:#dbe9ff,stroke:#2f62c9,color:#111111
```

| Command | What it does | What it writes into the run folder |
|---|---|---|
| `extract` | reads the source | `run-facts.json`, and `code-graph.json` for code, `documents.json` for the judges of a text, or `outline.json` for the small questions of a text. With the text stages it also writes `extraction/answers/` and, at their end, `abstractions.json`, `enrichments.json`, `found.md`, `coverage.md` and `coverage.json` |
| `plan` | builds the abstractions where `extract` did not, matches each check, counts the cost | `abstractions.json`, `enrichments.json`, `sources.json`, `plan.json`. The judges also get `prepare.json` and `cost-plan.json`, and small questions of code get `coverage.md` and `coverage.json` |
| `next` | saves the answers of a stage and opens the next one | `stages/<stage>.<n>.workflow.js`, `answers/<call hash>.json`, `answers/refused/`, and `given-files/` with each file that a judge reads |
| `results` | decides, joins, takes the second look, reports | `results.json`, and the report files of its way |

1 workflow, `abstraction-review-ask`, asks every stage of both ways and knows no failure. A stage of more than 500 calls is asked in parts, 1 workflow after the other (D524 ss).

### The 7 slots

A slot is a named place for further model calls. An empty slot is the value `null` of its key and makes no call. `RS/checks/Slots.mjs` reads a slot, and `RS/results/SlotCalls.mjs` writes its calls.

```mermaid
flowchart TB
  S1["<b>prepare</b><br/>judges: I/O screen<br/>small questions: empty"]:::j
  Q["<b>The questions or the judges</b>"]:::q
  S2["<b>search</b><br/>empty in both"]:::e
  S3["<b>decideByModel</b><br/>empty in both"]:::e
  D["<b>Script decides</b><br/>each check apart, then joins"]:::s
  S4["<b>answerQuestions</b><br/>judges: answer finder<br/>small questions: empty"]:::j
  S5["<b>refute</b><br/>judges: refuter<br/>small questions: empty"]:::j
  S6["<b>verify</b><br/>judges: verifier<br/>small questions: empty"]:::j
  S7["<b>answerQuestions, 2nd time</b><br/>judges: what was lowered<br/>small questions: empty"]:::j
  S8["<b>ownSection</b><br/>empty in both"]:::e
  R["<b>Report</b>"]:::i
  S1 --> Q --> S2 --> S3 --> D --> S4 --> S5 --> S6 --> S7 --> S8 --> R
  classDef i fill:#ffffff,stroke:#5f6368,color:#111111
  classDef s fill:#eceff1,stroke:#5f6368,color:#111111
  classDef q fill:#dbe9ff,stroke:#2f62c9,color:#111111
  classDef j fill:#ffe8cc,stroke:#e37400,color:#111111
  classDef e fill:#ffffff,stroke:#5f6368,stroke-dasharray:6 4,color:#111111
```

| Order | Slot | Stands in | In a run of the judges | In a run of the small questions |
|---|---|---|---|---|
| 1 | `prepare` | `AN/Run.mjs` | the I/O screen, in 1 or 2 calls | empty |
| 2 | `search` | the script of a failure | empty | empty |
| 3 | `decideByModel` | the script of a failure | empty | empty |
| 4 | `answerQuestions` | `AN/Run.mjs` | the answer finder, on the questions, and a second time on what the verifier lowered | empty |
| 5 | `refute` | `AN/Run.mjs` | the refuter | empty |
| 6 | `verify` | `AN/Run.mjs` | the verifier | empty |
| 7 | `ownSection` | `AN/Run.mjs` | empty | empty |

- `Run.mjs` fills 4 slots, and `ChecksByFailure.mjs` says that its run asks none of them. A folder of own checks asks the slots of its own `Run.mjs`.
- `search` and `decideByModel` run before the script decides, the second look after the join, and `ownSection` last.
- The calls of a filled slot count in the plan. The number of the second look is known only after the answers, so the plan says that its line is an upper bound.

## 2. The questions that read a text, EA1 to EA8

These questions stand in `plugins/laminar/agents/abstraction-review/find-abstractions/`. They run only where the small questions review a document or a text. The judges read a document by its sections, with no question before them. The name of a file is the id, a hyphen and the name below, such as `EA1-what-each-column-holds.md`. The example is an invented toy shop.

| Id and agent file | Exact question | Response format | Example answer | Where it goes |
|---|---|---|---|---|
| EA1 `what-each-column-holds` | What does each column of the table hold? | `{ columns: [{ number, holds: name / owner / owned / parts / limit / text / label }] }` | column 1 `name`, column 2 `text` | the names go to stage 2 |
| EA2 `what-each-list-item-is` | What does each item of the list start with? | `{ items: [{ number, starts: name / statement / label }] }` | item 1 `name` | the names go to stage 2 |
| EA3 `which-things-are-named` | Which things do the sentences name? | `{ names: [{ sentence, name }] }` | sentence 1 `Order service` | the names go to stage 2 |
| EA4 `which-rules-are-stated` | Which sentences state a choice that people made? | `{ sentences: [{ number, rule: states / tries out / none }] }` | sentence 2 `states` | a sentence with `states` goes to EA8 |
| EA5 `how-things-relate` | What do the sentences say that 1 thing does with another? | `{ relations: [{ sentence, from, relation: calls / reads / writes / depends / owns / holds, to }] }` | sentence 3: 1 `writes` 2 | relations, and the writers and owners that IM reads |
| EA6 `what-is-said-of-each-thing` | What does each sentence say about the things it names? | `{ statements: [{ sentence, name, says: is for / does / limit / is new / changes / is removed / stays }] }` | sentence 1, name 1 `does` | the statements that PF reads |
| EA7 `which-things-are-described` | From which of the names does a reader learn what stands behind them? | `{ things: [{ number, part: described / around }] }` | name 1 `described` | a name with `around` is only mentioned, and the checks leave it out |
| EA8 `whether-it-states-a-rule` | Does the sentence state a choice that people made? | `{ rule: states / tries out / none }` | `states` | a decision that IM reads |

EA1 to EA3 run at the same time, then EA4 to EA7, then EA8 with 1 call for each sentence. A quote or a name that a script does not find word for word in the source is dropped and counted in `coverage.json`.

## 3. The cycle of 1 question

Every call of both ways goes through this cycle, the text questions and the judges too.

```mermaid
flowchart TB
  A["<b>1 abstraction</b><br/>the fields that the question sees"]:::i
  C["<b>Script writes the calls</b><br/>agent, message, answer form"]:::s
  H["<b>Agent answers</b><br/>1 call, 1 question"]:::q
  B{"Did an answer<br/>come back?"}:::s
  V{"Does it fit<br/>its form?"}:::s
  G["<b>Save the answer</b><br/>answers/‹call hash›.json"]:::s
  M{"Is a next<br/>question due?"}:::s
  D{"Script<br/>decides"}:::s
  F["<b>Finding</b>"]:::f
  Q["To consider"]:::p
  P["Pass"]:::p
  N["Not judged"]:::p
  A --> C
  C -->|"all calls of the stage at once"| H
  H --> B
  B -->|"no: the workflow<br/>asks once more"| H
  B -->|"no, 2 times"| N
  B -->|"yes"| V
  V -->|"no: the stage<br/>opens once more"| C
  V -->|"no, 2 times"| N
  V -->|"yes"| G
  G --> M
  M -->|"yes: next stage"| C
  M -->|"no"| D
  D --> F & Q & P
  classDef i fill:#ffffff,stroke:#5f6368,color:#111111
  classDef s fill:#eceff1,stroke:#5f6368,color:#111111
  classDef q fill:#dbe9ff,stroke:#2f62c9,color:#111111
  classDef f fill:#fde2df,stroke:#c5221f,color:#111111
  classDef p fill:#dff3e4,stroke:#188038,color:#111111
```

| Step | What it holds |
|---|---|
| The call | `callHash`, `label`, `agentType`, `model`, `effort`, `message` and `schema` |
| The message of a small question | only the text under review, such as `Name: Order` and the numbered list; the question stands in the agent file |
| The message of a judge | the path of 1 file under `given-files/`, the checks to answer and, behind the screen, its answers |
| No answer | the workflow asks 1 time more. A call that died 2 times is not opened again in this round |
| A wrong form, or a call that a cut workflow left out | `next` opens the stage 1 time more. So 1 planned call starts at most 4 agents. The text stages also open again for a call that died |
| The call hash | an equal call is asked once and paid once, also after a stop |
| Not judged | 1 question with no answer leaves its check not judged, never passed; the other checks go on. A finding that does not need the missing answer still stands. The 1 exception is the presence screen: with no answer from it, its judges are asked every check |
| A new round | a new `plan` in the same run folder keeps every answer and asks the others again |

## 4. UP: unnamed part failure

State: **built, and in release 1** by D524 (ll) and (mm). The move changed no question and no join. The check is `UP/detailsAmongParts` in `AN/simplicity/unnamed-part-failure/UP.mjs`. It asks: does everything in the list stand on the level of the name, or are some entries details of a part that nobody named? It runs on every abstraction that has a name and 2 or more inner abstractions. A class gives 2 lists, its public methods and its public fields, and each list with 2 or more entries is asked alone. Every question sees the name, the name of the enclosing abstraction where there is 1, and the whole list with the visible part of each entry. All 6 messages have the same words, and none shows the internals of an entry.

**The name of a list under a heading is the heading.** The questions see the words of the heading, and not the thing that the list is about. A table of parts under *Systems* is judged as parts of *Systems*, also where the sentence above it says that they are the parts of a shop. How a reader takes such a list is an open question for a person (section 18).

```mermaid
flowchart TB
  O["<b>1 list</b><br/>name and all entries,<br/>the same for each question"]:::i
  subgraph R1["1 stage, all at once"]
    A["<b>UP1</b><br/>Which are together for<br/>the same thing?"]:::q
    B["<b>UP2</b><br/>Direct part<br/>or detail?"]:::q
    C["<b>UP3</b><br/>Where does<br/>each belong?"]:::q
    S["<b>UP4</b><br/>Which schema,<br/>which place in it?"]:::q
    E["<b>UP5</b><br/>Which names only<br/>list steps?"]:::q
    V["<b>UP20</b><br/>Do some tell of<br/>1 smaller thing?"]:::q
    A ~~~ S
    B ~~~ E
    C ~~~ V
  end
  K{"Does UP1 give the group,<br/>or is it the whole list?"}:::s
  L{"Is it 1 entry alone,<br/>from UP3 or UP20, or from<br/>UP5 in a document?"}:::s
  G{"Does another question<br/>name 1 of its entries?"}:::s
  J["<b>Script joins the groups</b><br/>into parts"]:::s
  F["<b>Finding</b><br/>1 line for each part"]:::f
  P["Pass"]:::p
  O --> R1
  R1 -->|"no group"| P
  R1 -->|"each group"| K
  K -->|"yes"| G
  K -->|"no"| L
  L -->|"yes"| G
  L -->|"no: it is enough alone"| J
  G -->|"yes"| J
  G -->|"no: it is dropped"| P
  J --> F
  classDef i fill:#ffffff,stroke:#5f6368,color:#111111
  classDef s fill:#eceff1,stroke:#5f6368,color:#111111
  classDef q fill:#dbe9ff,stroke:#2f62c9,color:#111111
  classDef f fill:#fde2df,stroke:#c5221f,color:#111111
  classDef p fill:#dff3e4,stroke:#188038,color:#111111
```

The script first drops the groups that the rules below name, such as a group whose thing is Name itself. UP4 never gives a group that is the whole list.

| Id | Exact question | Response format | What makes a group | Alone enough |
|---|---|---|---|---|
| UP1 | Which of these inner abstractions are together for the same thing, where that thing is less than Name? | `{ anyGroup: none / some / not sure, groups: [{ members: [numbers], thing: text }] }` | a group beside `some` | **never** |
| UP2 | Is each entry a direct part of what the name of the whole describes, or only a detail of 1 of its parts? | `{ entries: [{ number, answer: direct part / detail / not sure, of: text }] }` | the details of the same part | **yes**, also with 1 detail |
| UP3 | Where does each of these belong? | `{ entries: [{ number, place: text }] }`, where the text is `here`, the number of an entry, or another place | the entries of the same other place | with 2 or more entries |
| UP4 | Which schema does this list match? Which place in it does each one take? | `{ schema: text, places: [{ number, place: text }] }` | 2 or more entries in 1 place, beside another place | **yes** |
| UP5 | Does the name of one of these only list small steps, or join unrelated things, so that it names no 1 part of Name? | `{ numbers: [numbers] }` | each number alone, with no name | **in code yes**, in a document no |
| UP20 | Does each of these inner abstractions tell something about Name itself, or do some of them tell about 1 smaller thing that nothing here names? | `{ first: all about Name itself / some about a smaller thing / not sure, groups: [{ thing: text, members: [numbers] }] }` | a group beside `some about a smaller thing` | with 2 or more entries |

**So a finding can rest on 1 question.** UP2, UP4 and, in code, UP5 can each report a group that no second question names. UP3 and UP20 can do so for 2 or more entries.

**1 entry alone needs a second question where UP1, UP3 or UP20 names it, and in a document also where UP5 names it.** The rule for UP5 came after the final test, because the total row of a table or 1 name can read there as a list of steps. UP2 is the exception: 1 detail of UP2 stands alone also in a document.

The example is stored: the public fields of `Order`, with 1 id, 2 to 4 facts of the customer, 5 to 8 the shipping street, city, postal code and country, 9 to 12 the same of the billing address, 13 total and 14 status. UP2 calls 2 to 12 details of 3 things. The script gives 3 parts: customer, shipping address and billing address.

### The rules of the script

| Rule | Reason |
|---|---|
| UP1 counts only with `some`, and UP20 only with `some about a smaller thing` | the first answer is the choice of the question |
| A second question is a group of another of the 6 questions that holds 1 of the same entries | different questions make different mistakes |
| A group that is the whole list needs a second question | its name can be only another word for Name. By D521 (cc) such a list can still fail |
| A group whose thing is Name itself is dropped, and in UP2, UP3, UP4 and UP20 an entry that is itself the thing is taken out of its group | the part is named already |
| A group of UP1 is dropped where the only other entry has the name of the group, and UP2 calls no entry of it a detail | the kind stands beside its name |
| The only entry that a group of UP1 leaves out is reported too, unless it has the name of the group | the group says that the list holds 2 levels, and the 1 entry can be the detail |
| A group whose thing is only the title of the table column that the entries stand in is dropped | the column names it |
| UP4 needs 2 or more entries in 1 place | 1 entry in a place is normal |
| UP3 with 1 entry alone in a place counts only where another entry is `here` | without a direct part beside it, 1 detail says nothing |
| `not sure` gives no group | a group of doubts names no part |
| UP2, UP3 and UP4 give each number exactly once | a missing entry is an answer out of its format: asked once more, then not judged |

**How the script reads the free text of UP3 and UP4**

- UP3: a text of digits is the entry with this number, and its name becomes the name of the part. `here`, Name itself and the number of the entry itself mean a direct part. From any other text the script takes the words before the first `,`, `;`, `:` or `(`, cuts lead words such as *detail of*, *belongs to* and *inside*, and compares without case, plural and possessive endings. 2 entries with the same words have the same place.
- UP4: the script compares the places in the same way. It reads no meaning, so *strategy* and *concrete strategy* are 2 places. The question asks for the same word for the same place for this reason.

### Joining groups that share an entry

The script takes the groups in the order UP1, UP2, UP3, UP4, UP5, UP20 and builds the parts 1 after the other:

1. 2 groups are 1 part where they hold the same entries or share 2 or more. 2 groups that share only 1 entry stay 2 parts.
2. A group that belongs to 2 or more parts by rule 1 is left out, unless it holds an entry of no part. Then it stands apart.
3. A join that would cover the whole list is not made, and the group stands apart. So a join never turns a finding into a pass.
4. The part takes the first name that says something, in the order above. With no name the finding says *A part*.
5. Where the larger of 2 groups only adds the entry that is the thing itself, the smaller one stays.
6. A group of UP5 joins no part, because a name that lists steps is another fault. It is dropped only where a part holds the same entry alone.

All parts of 1 list make 1 finding. There is no question to the writer in UP. Where the thing of a part is the name of an entry, the finding says that the details stand beside it. Else it says that the part has no name.

**What stays possible:** a detail that stands in 2 groups with only that 1 entry in common is shown 2 times, and a number of UP5 stands as a part with no name beside the part that holds the same entry.

### What is known of this flow

| Measure | Right details | Clean lists reported | Kind of number |
|---|---|---|---|
| 120 older lists of code | 55.1% | 5.4% | counted on stored answers of 3 runs, on lists that shaped the questions |
| 47 newer lists | 81.2% | 8.3% | the same, on lists that shaped no question; the join was chosen after the answers were read |
| 12 unread documents, 1 run | 7 of 12 due lines | 3 clean lines, and 31 findings that no line names | the final test, before the rule on UP5 (section 18) |

- The first 2 rows are the join as built. The rule on UP5 in a document changes nothing in them, because those lists count as code.
- **D524 (ll) lets UP into release 1 with these numbers stated.** The bar of (bb) no longer keeps it out, and the older lists miss it by 4.9 points.
- All tries before this join stand in [analysis-unnamed-part-failure.md](analysis-unnamed-part-failure.md).

## 5. PF: prediction failure

The results on names stand in [analysis-misleading-names.md](analysis-misleading-names.md). By D524 (hh) the judges stay the ones who judge a name in code.

`AN/simplicity/prediction-failure/PF.mjs` asks: does the name lead a reader to what is really there? It holds 2 checks of small questions. They run at the same time and decide apart. Both leave out a name in code, unless the run names the check with `--checks`.

### Chain 1: the name against its content

It runs on an abstraction with a name and 1 or more statements. It is the check `PF/misleadingName`. It leaves out a name that only a sentence mentions and a name that a standard gives.

```mermaid
flowchart TB
  O["<b>1 abstraction</b><br/>name and statements"]:::i
  subgraph R1["Stage 1"]
    A["<b>PF1</b><br/>What does a reader expect<br/>of this name?<br/><i>text</i>"]:::q
  end
  subgraph R2["Stage 2"]
    B["<b>PF2</b><br/>What does each statement<br/>do to the prediction?<br/><i>expected / new / wrong</i>"]:::q
  end
  subgraph R3["Stage 3: 1 of them, or none"]
    C["<b>PF3</b><br/>Does Name mislead about<br/>each statement?<br/><i>fits / misleads</i>"]:::q
    D["<b>PF4</b><br/>Does the name lead to what<br/>stands behind it?<br/><i>yes / no</i>"]:::q
  end
  F["<b>Finding</b><br/>expected against stated"]:::f
  Q["To consider"]:::p
  P["Pass"]:::p
  O -->|"only the names"| A
  O -->|"name, statements"| B
  A -->|"prediction"| B
  B -->|"1 or more wrong:<br/>only these"| C
  B -->|"all new, and a reader<br/>must open it"| D
  B -->|"otherwise"| P
  C -->|"1 or more<br/>misleads"| F
  C -->|"all fit"| P
  D -->|"no"| Q
  D -->|"yes"| P
  classDef i fill:#ffffff,stroke:#5f6368,color:#111111
  classDef q fill:#dbe9ff,stroke:#2f62c9,color:#111111
  classDef f fill:#fde2df,stroke:#c5221f,color:#111111
  classDef p fill:#dff3e4,stroke:#188038,color:#111111
```

The example is invented: `Open order` with the statements 1 *the customer has received it* and 2 *the invoice is paid*.

| Id | Exact question | Response format | Example answer | Where each result goes |
|---|---|---|---|---|
| PF1 | What does a reader expect of this name, before reading anything else? | `{ prediction: text }` | an order that is not finished yet | the text goes into the message of PF2 and into the finding |
| PF2 | What does each statement do to the prediction of the reader? | `{ verdicts: [{ number, verdict: expected / new / wrong }] }` | 1 wrong, 2 wrong | any wrong: PF3 with only these statements. All new and `mustBeOpened`: PF4. Otherwise: pass |
| PF3 | Does Name mislead a reader about each statement? It does not see the prediction. | `{ verdicts: [{ number, verdict: fits / misleads }] }` | 1 misleads, 2 misleads | any misleads: finding. All fit: pass |
| PF4 | Does this name lead a reader to what stands behind it? | `{ leads: yes / no }` | no | no: a question to the writer. Yes: pass |

The second sentence in the row of PF3 is a note and no part of the question.

**PF1 is the 1 exception to the rule of closed answers.** D524 (c) asks for a category or a choice. PF1 answers in free text, because PF2 must read what the reader expects, and no closed list holds every expectation. No script reads its meaning.

The free texts beside a closed answer, such as `of` in UP2, `isFor` in PF5 or `moment` in IM6, are no further exception: the closed field decides, and the text names a part or stands in the sentence of a finding. The places of UP3 and UP4 are read by the rules of section 4.

### Chain 2: the place of each inner abstraction

It runs on an outermost name with 2 or more inner abstractions and 1 or more other names beside it. It is the check `PF/misplacedInnerPart`.

```mermaid
flowchart TB
  O["<b>1 outermost name</b><br/>its inner abstractions and<br/>the names beside it"]:::i
  subgraph R1["Stage 1"]
    B["<b>PF5</b><br/>Which does Name<br/>not describe?<br/><i>numbers</i>"]:::q
  end
  subgraph R2["Stage 2: 1 call for each"]
    A["<b>PF6</b><br/>Under which names would<br/>a reader look for it?<br/><i>names</i>"]:::q
  end
  F["<b>Finding</b><br/>no name leads<br/>a reader to it"]:::f
  Q["To consider"]:::p
  P["Pass"]:::p
  O -->|"name, whole list"| B
  B -->|"none: stop here"| P
  B -->|"only these"| A
  O -->|"all names"| A
  A -->|"no name"| F
  A -->|"only other names"| Q
  A -->|"also this name"| P
  classDef i fill:#ffffff,stroke:#5f6368,color:#111111
  classDef q fill:#dbe9ff,stroke:#2f62c9,color:#111111
  classDef f fill:#fde2df,stroke:#c5221f,color:#111111
  classDef p fill:#dff3e4,stroke:#188038,color:#111111
```

The example is invented: `Kitchen` with 1 stove and 2 shower, beside the name `Bathroom`.

| Id | Exact question | Response format | Example answer | Where each result goes |
|---|---|---|---|---|
| PF5 | Which of Inner abstractions does Name not describe? | `{ elsewhere: [{ number, isFor: text }] }` | 2, for washing | each number: 1 call of PF6. None: pass |
| PF6 | Under which of Names would a reader look for Inner abstraction? | `{ tells: text, names: [numbers] }` | tells *washes a person*, names: Bathroom | no name: finding. Only other names: a question to the writer (D524 oo). Also this name: pass |

- PF6 sees 1 inner abstraction and all names. It is not told where the inner abstraction stands.
- A finding needs both answers against the place, and no other name that leads a reader to the inner abstraction. Where other names do, the report asks: *Does a reader look for it under ...?* Most wrong reports of PF in documents came from this case (D524 oo).
- PF5 sees at most 28 words of the text of each inner abstraction, and PF6 at most 110. A misplaced sentence after the first 28 words is hidden from PF5 (section 19).
- The key `askedInnerParts` of the step chooses the calls of PF6, and the script finds each answer by the number of the inner part.
- By the stored answers, this order gives the same findings with 69 to 78 percent fewer calls of this chain. Its price is 1 more stage.
- An inner abstraction that PF5 does not name gets no call of PF6, so it can never leave the check not judged.

## 6. IM: incomplete mental model

`AN/simplicity/incomplete-mental-model/IM.mjs` asks: is the same thing decided or changed in several places? It holds 2 checks of small questions, `IM/decisionInSeveralPlaces` and `IM/changeInSeveralPlaces`. Both flows are built and in release 1. The second one has the form of D524 (pp). The reading of code gives the deciding lines and no writers, so only a document measures them.

### Chain 1: 1 decision in several places

It runs on each decision that the source states.

```mermaid
flowchart TB
  O["<b>1 decision</b><br/>and all other decisions<br/>and checks of the source"]:::i
  subgraph R1["Stage 1: at the same time"]
    A["<b>IM1</b><br/>Which others settle<br/>the same point?<br/><i>numbers</i>"]:::q
    B["<b>IM2</b><br/>Which checks expect<br/>another answer?<br/><i>numbers</i>"]:::q
    X["<b>IM5 and IM7</b><br/>on this decision alone:<br/>what it tells, who decides"]:::q
  end
  subgraph R2["Stage 2: at the same time"]
    C["<b>IM3</b><br/>Do they repeat<br/>or contradict it?<br/><i>repeats / contradicts / neither</i>"]:::q
    D["<b>IM4 and IM5</b><br/>Which result does it give for<br/>each check? What does it tell?"]:::q
  end
  subgraph R3["Stage 3: as needed"]
    E["<b>IM7</b><br/>Who works out<br/>the answer?<br/><i>who, for each place</i>"]:::q
    H["<b>IM5</b><br/>What does it tell?<br/><i>rule / option / today /<br/>event / once</i>"]:::q
    I["<b>IM6</b><br/>Can both hold?<br/><i>yes / no</i>"]:::q
  end
  G{"<b>Script</b><br/>decides"}:::s
  F["<b>Finding</b><br/>1 point, 2 answers,<br/>or several deciders"]:::f
  Q["To consider"]:::p
  P["Pass"]:::p
  O -->|"has other<br/>decisions"| A
  O -->|"has checks"| B
  O -->|"names 2 or more<br/>that act"| X
  A -->|"numbers"| C
  B -->|"numbers"| D
  C -->|"repeats"| E
  C -->|"repeats or<br/>contradicts"| H
  C -->|"contradicts"| I
  A & B -->|"none"| G
  C -->|"neither"| G
  X & D & E & H & I --> G
  G --> F & Q & P
  classDef i fill:#ffffff,stroke:#5f6368,color:#111111
  classDef s fill:#eceff1,stroke:#5f6368,color:#111111
  classDef q fill:#dbe9ff,stroke:#2f62c9,color:#111111
  classDef f fill:#fde2df,stroke:#c5221f,color:#111111
  classDef p fill:#dff3e4,stroke:#188038,color:#111111
```

The example is invented: the decision *Delivery is free for an order above 50 euros*, with the other decisions 1 *All prices include tax* and 2 *Checkout adds no delivery fee from 40 euros*.

IM5 can stand in all 3 stages with the same message. An equal call is asked once, so it is paid once.

| Id | Exact question | Response format | Example answer | Where each result goes |
|---|---|---|---|---|
| IM1 | Which other decisions settle the same point as Decision? | `{ samePoint: [numbers] }` | 2 | numbers: IM3. None: nothing |
| IM2 | Which checks expect another answer than the decision gives? | `{ differing: [numbers] }` | not asked, because the source has no check | numbers: IM4 with only these checks. None: nothing |
| IM3 | Do these decisions repeat Decision or contradict it? | `{ settles: text, holdsFor: text, places: [{ place, settles, holdsFor, verdict: repeats / contradicts / neither }] }` | 2 contradicts | repeats: IM5 and IM7. Contradicts: IM5 and IM6. Neither: nothing |
| IM4 | Which result does Decision give for each of these checks? | `{ checks: [{ check, byDecision: text, isAnotherResult: yes / no }] }` | not asked | yes: finding, where IM5 says rule. No: nothing |
| IM5 | What does Decision tell? | `{ tells: rule / option / today / event / once }` | rule | rule, today: the pair and the deciders stay. The others: they leave. A check of IM4 counts only with rule |
| IM6 | Can Decision and this other decision both hold? | `{ places: [{ place, moment: text, canBothHold: yes / no }] }` | 2 no | no: finding. Yes: nothing |
| IM7 | Who works out the answer in each of these places? | `{ here: [{ isNamed, who }], elsewhere: [{ place, isNamed, who }] }` | not asked, because no place repeats it | 2 or more named: finding. 1 or nobody named: nothing |

- **2 cells of 1 table row are never compared** as 2 answers of a rule (D524 rr), because a table with a column for today and 1 for the plan holds 2 answers on purpose.
- **A pair counts only from both sides.** The other decision runs through the same flow, and both must give the same verdict and the same answer of IM5. A decision outside the run cannot answer, and then 1 side is enough.
- **An answer that leaves out a place is no answer** (D524 s). IM3, IM4, IM6, IM7 and IM9 give each number exactly once, else the call is asked once more and then not judged. Where the other side is not judged, the pair is not judged.
- **1 decision with 2 deciders is asked with no other place.** Where the words of a decision name 2 or more things that act, and none is a part of the other, IM5 and IM7 are asked on this decision alone. 2 named deciders are then a finding, although no other decision repeats it.
- **A whole and its part count as 1 decider**, such as checkout and its shipping calculator. The part stays, and the whole leaves the count.
- These 2 rules and the bar of IM5 for the checks repair 3 faults of the script. They add at most 80 calls over the 18 eval documents.
- **To consider** comes where the names of 2 deciders may be the same thing, so a script cannot say if there are 1 or 2.
- The word *check* in IM2 and IM4 means a text of the source that tests the decision, such as an example with numbers.

### Chain 2: data that several change

It runs on data whose name the document sets apart and that something writes. It also runs on data that only sentences name, where that data has 2 or more writers and no owner, and its sentences name an abstraction that may keep it.

```mermaid
flowchart TB
  K{"<b>Script</b><br/>do only sentences name<br/>the data, and may another<br/>abstraction keep it?"}:::s
  Q0["<b>IM11</b><br/>In which abstraction<br/>is it kept?<br/><i>words, number or 0</i>"]:::q
  O{"<b>Script</b><br/>how many owners of<br/>the data are named?"}:::s
  B["<b>IM8</b><br/>Which writers write<br/>the same data?<br/><i>data, writers</i>"]:::q
  A["<b>IM9</b><br/>Does each writer change it<br/>itself, or ask the owner?<br/><i>itself / asks the owner / not said</i>"]:::q
  H["<b>IM10</b><br/>How long does each<br/>writer write it?<br/><i>stays / ends / once /<br/>option / not said</i>"]:::q
  G{"<b>Script</b><br/>is a finding<br/>still possible?"}:::s
  C["<b>IM12</b><br/>Does each change what another<br/>wrote, or only add lines?<br/><i>changes / only adds</i>"]:::q
  F["<b>Finding</b><br/>changed outside its owner,<br/>or by several with no owner"]:::f
  Q["To consider"]:::p
  P["Pass"]:::p
  K -->|"yes"| Q0
  K -->|"no"| O
  Q0 -->|"0, or no proof"| P
  Q0 -->|"an abstraction: go on with<br/>the data as it is kept there"| O
  O -->|"none, and 2 or<br/>more writers"| B
  O -->|"1, and<br/>another writer"| A & H
  O -->|"2 or more:<br/>no call"| Q
  B -->|"2 or more write<br/>the same"| A & H
  B -->|"none shared"| P
  A & H --> G
  G -->|"yes"| C
  G -->|"it is open"| Q
  G -->|"no"| P
  C -->|"changes"| F
  C -->|"only a writer under a<br/>heading such as today"| Q
  C -->|"the others only add"| P
  classDef s fill:#eceff1,stroke:#5f6368,color:#111111
  classDef q fill:#dbe9ff,stroke:#2f62c9,color:#111111
  classDef f fill:#fde2df,stroke:#c5221f,color:#111111
  classDef p fill:#dff3e4,stroke:#188038,color:#111111
```

Where the data has 1 owner and no other writer, or no owner and 1 writer, no question is asked, and the check is not asked.

The example is invented: the data `stock` with the owner `Warehouse` and the writer 1 `Returns job`, with the text *The Returns job adds the returned toys to the stock table*.

| Id | Exact question | Response format | Example answer | Where each result goes |
|---|---|---|---|---|
| IM11 | In which of the abstractions is the data kept? | `{ words: text, keeper: number or 0 }` | not asked, because the document sets `stock` apart | a number whose `words` a script finds in a text that names this abstraction or stands under its heading: the questions below on the data as it is kept there. Else: pass |
| IM8 | Which writers write the same data? | `{ shared: [{ data: text, writers: [numbers] }] }` | not asked, because 1 owner is named | 2 or more writers: IM9 and IM10. Otherwise: pass |
| IM9 | Does each writer change the data itself, or does it ask the 1 abstraction that owns the data? | `{ changes: [{ number, words: text, change: asks the owner / itself / not said }] }` | 1, *The Returns job adds*, itself | `itself` can give a finding, `not said` a question to the writer, `asks the owner` nothing |
| IM10 | How long does each writer write the data? | `{ times: [{ number, words: text, lasts: stays / ends / once / option / not said }] }` | 1 stays | `ends`, `once` and `option` with words take the writer out. The others stay in |
| IM12 | Does each writer change or remove what another writer wrote, or does it only add lines of its own? | `{ writes: [{ number, words: text, does: changes / only adds }] }` | 1 changes | `only adds` with words from the text takes the writer out |

**What is a finding**

- With 1 named owner: 1 other writer that changes the data itself, goes on doing so, and does more than add lines.
- With no owner: 2 or more such writers of the same data, where 1 or more of them changes what another wrote. They must be 2 things for sure, and no 1 service holds all of them.

**What is a question to the writer**

- The text names 2 or more owners. No model is asked.
- The text does not say who makes the change.
- The writers may be 1 thing, or they all belong to 1 service.
- The finding rests on a writer that stands only under a heading such as today or an option, and the text does not say whether it goes on. This is the form of D524 (pp).

**Rules of the script**

- `itself` counts only where a script finds the quoted words in the text. Otherwise the answer is read as `not said`.
- IM12 is asked only where the answers of IM9 and IM10 would give a finding.
- IM9, IM10 and IM12 are each asked by a step for data with an owner and by a step for data with none. All 4 questions on the writers, IM8, IM9, IM10 and IM12, have a second set of steps for the data that IM11 finds. It is always 1 question with 1 id and 1 agent file.
- A check of a value at the entry and the check of the object that keeps it are 2 rules with 2 owners, by D524 (gg).

**What is known:** on 6 unread documents in 3 runs, IM reports 1 of 9 due results, asks a question for 4 and misses 4, with at most 1 wrong finding in each run (D524 pp). The final test stands in section 18.

## 7. The form of a finding and of the report

This section shows the report of the small questions. Section 21 says what the judges write.

### 1 finding

`findings.json` has version 5. This is 1 finding of the filled example below:

```json
{
  "abstractionId": "design:/order-service/find-order",
  "abstractionPath": "Order service / Find order",
  "failure": "Prediction Failure",
  "checkId": "PF/misleadingName",
  "why": "A reader of Find order expects: Returns the order that matches an id. The source states: It also marks the order paid where a payment exists.",
  "places": [
    { "source": "toy-shop.md", "fromLine": 5, "toLine": 5, "text": "- Find order: returns the order with its lines. It also marks the order paid where a payment exists." }
  ],
  "joinedAbstractionIds": []
}
```

- A question to the writer has the same keys with `consider` in place of `why`, and stands in the list `considerations`.
- The file also holds `version`, `source`, `decidedFindings`, `decidedConsiderations`, `leftOutByANarrowing`, `checksNotAsked`, `coverage`, `notRead` and `stageCosts`.
- A finding holds no fix (D524 j). The review also reports a finding where the rule is broken on purpose or where another source settles the name (D524 m). Who uses the report decides what to do with it.
- A finding can also hold `confidence`, `whatWouldConfirm`, `checkIds`, `undecidedCheckIds` and `missingLooks`. Only a folder of own checks that fills these slots gives them, because the shipped small questions have no second look.
- `checkId` is the id of the check and never the id of a question.
- 2 findings of the same check become 1 only where they are on the same thing: the same abstraction, the same place and the same text (D524 s). The finding then keeps the `why` of each.

### The template

A section with nothing in it is left out.

```text
# Abstraction review

**Run** · {source} · {n} finding(s), {n} to consider, {n} decided, {n} not judged

## Findings

### {kind of finding}

{what this kind does to a reader, 1 sentence}

#### {name of the abstraction}

{1 sentence of the finding} ({failure}, {check id})

- Line {n}: "{quoted source line}"
- In: {path around it}

## To consider

{questions to the writer, in the same form}

## Decided findings

{each finding that the user decided before, with the decision}

## Left out by a narrowing

{line of the project, and what it left out}

## Not judged

{each check with no answer; not judged is never a pass}

{n} checks ran: {check ids}. {n} places were not read; `found.md` lists them.
```

The kinds stand in this order: *What is decided or changed in more than 1 place*, *Names that mislead*, *Details that stand outside their part*, *Failures told as success*, *Rules decided in the wrong part*, *1 request for each item*, *Other findings*. The script of each failure gives its title, its sentence and its place in this order.

For the unnamed part failure the sentence is replaced by `{failure}, {check id}:` and 1 line for each part: `- **{part}** has no name here. Its details: {entries} (lines {n}-{n}).`

### 1 filled report

The commands before the move wrote this report from an invented toy shop. The answers were written by hand, and no model was called.

```markdown
# Abstraction review

**Run** · toy-shop.md · 2 finding(s), 0 to consider, 0 decided, 0 not judged

## Findings

### Names that mislead

The name makes a reader expect 1 thing, and the lines below it say another.

#### Find order

The name promises: Returns the order that matches an id. (Prediction Failure, PF/misleadingName)

- Line 5: "It also marks the order paid where a payment exists."
- In: Order service

### Details that stand outside their part

Each detail stands beside the part that it belongs to, or that part has no name, so a reader must work out alone what belongs together.

#### Order

Unnamed Part Failure, UP/detailsAmongParts:

- **customer** has no name here. Its details: customerFirstName, customerLastName, customerEmail (lines 10-12).

2 checks ran: PF/misleadingName, UP/detailsAmongParts.
```

## 8. What is built

Every point that D524 asks of the engine is built.

| Point | Where |
|---|---|
| The 4 commands `extract`, `plan`, `next` and `results` | `RS/runReview.mjs` and `RS/cli/` |
| The choice of the way | `RS/cli/commands/CommandOptions.mjs`, `RS/cli/AskedChecks.mjs`, and the 2 lists `AN/ChecksByFailure.mjs` and `AN/ChecksOfTheCodeReview.mjs` |
| 1 script for each failure, in the folder of its group and failure (D524 b, d) | `AN/`, read by `RS/checks/CheckFolder.mjs`. Section 22 lists them |
| The ids of the questions at the start of the file names (D524 a, n) | `plugins/laminar/agents/abstraction-review/`, held by the rules check `question-agents`. The folder keeps its old name, because the name of an agent stands in its calls |
| UP1 to UP5 and UP20 at the same time, and the join of D524 (mm) | `UP.mjs`, with `JoinedQuestions.mjs` and `JoinedParts.mjs` in its subfolder `groups-of-the-answers/` |
| The data that another abstraction keeps, IM10 to IM12 (D524 pp) | `IM.mjs`, with `KeptData.mjs` and `DataWithoutOneOwner.mjs` in its subfolder `change-in-several-places/` |
| LD4 and the sentence after a decision (D524 rr) | `LD.mjs` and `RS/ask/SentenceAfterTheDecision.mjs` |
| PF5 first, then PF6 only on its numbers (D524 n) | `PF.mjs`, with the key `askedInnerParts` |
| The keys of a step | `RS/checks/StepForm.mjs` |
| The order in which the modules of the scripts may import each other | `.claude/skills/run-checklist/tests/review-scripts/ModuleOrder.mjs` |
| The stage of each step, from what it follows and what it reads | `listStagesOfTheCheck` in `RS/checks/CheckFolder.mjs` |
| The fields that a question sees | `RS/ask/AbstractionFields.mjs`, `RelationFields.mjs`, `DeciderFields.mjs`, `KeeperFields.mjs` |
| The text of `loop`, `par`, `alt` and `opt`, the values of a closed set, and REST contracts (D524 o, p) | `RS/document/abstractions/readers/` |
| The calls in loops, the callers and the deciding lines of code | `RS/review/prepare/abstractions/statements/` |
| 1 entry for 2 failures at 1 place | `RS/report/ReportEntries.mjs` (section 15) |
| The 7 slots (D524 g) | `RS/checks/Slots.mjs`, `RS/results/SlotCalls.mjs`, `AN/Run.mjs` |
| The judges and their second look | `RS/review/judges/`, `RS/review/findings/` and `RS/results/second-look/` |

- The bound of the plan counts each step with `when` in full, so the real count is lower. On 1 invented document the plan said at most 156 calls and 79 were made, with answers written by hand.
- The call hash holds the whole agent file. So every edit of an agent file, also of its name, makes the stored answers of this question useless for a comparison.

## 9. The question on the name is gone

By D524 (m) no question filters a result before the report. So the question `who-settles-the-name`, the state `kept out` and the mark `settledHere` left the engine. An abstractions file that a run wrote before this change is refused, because the form refuses an unknown key. So a stored file of an older run must be written again by `extract` before the engine reads it.

**What this costs a reader:** in the 5 real documents that version 8 reviewed, 19 of the 62 useless results were on names that another source settles. Nothing filters them now. The first look at a real document shows how many come back.

## 10. Open points

The points 1, 2 and 7 are ruled and built: the id of a check, the join of groups in UP (section 4), and a called system that takes only 1 item (section 12).

3. **The name of a list under a heading** (sections 4 and 18): whether a reader takes the heading or the thing that the list is about. A person decides it. UP1 as the first question is settled: all 6 questions run at the same time (D524 mm).
4. **The place of the own section of the report** (section 1), where a section also gives findings: they are not joined and get no second look.
5. **The order of search and decide** (section 1), until 1 of them is filled.
6. **UP on documents.** This is the default of a document now. The final test is the only measure of UP on documents, and its verdicts wait for point 3.
8. **A proof after the repairs** (section 18). It needs documents that nobody has read.
10. **A narrowing line for LI**, such as a system that a project cannot change. It works by the check id, as for every check, and no project has asked for it.
11. **FF1 on a set of values.** A heading or a type that holds only the values of a closed set also gets FF1. No text there tells what happens when something goes wrong, so the call is waste and can only give a wrong report. A count of these calls comes before any rule.
12. **The first run with real models** on this engine. D524 (aaa) puts a small smoke run before the review by laminar.

## 11. FF: a failure told as success

State: **built, and in release 1** in the form of D524 (ii). Sections 11 to 19 stand after the open points, so the numbers of the older sections stay.

`FF.mjs` asks: when something goes wrong, does the one who waits learn it? The check is `FF/failureToldAsSuccess` in `AN/correctness/fail-fast/FF.mjs`. It runs on each abstraction that holds texts of its own (the field `textsInside`, section 15), whatever its scale.

```mermaid
flowchart TB
  O["<b>1 abstraction</b><br/>name and the texts inside it"]:::i
  subgraph R1["Stage 1"]
    A["<b>FF1</b><br/>Which of Texts say what<br/>happens when something<br/>goes wrong?<br/><i>numbers</i>"]:::q
  end
  subgraph R2["Stage 2"]
    B["<b>FF2</b><br/>What does the one who waits<br/>for the result get then?<br/><i>1 choice for each number</i>"]:::q
  end
  subgraph R3["Stage 3: as needed"]
    C["<b>FF3</b><br/>What does the<br/>result say?<br/><i>1 choice for each number</i>"]:::q
    D["<b>FF4</b><br/>Does somebody act as if<br/>the failed work was done?<br/><i>yes / no / not said</i>"]:::q
  end
  G{"<b>Script</b><br/>decides for<br/>each case"}:::s
  F["<b>Finding</b><br/>a failure is told<br/>as success"]:::f
  Q["To consider"]:::p
  P["Pass"]:::p
  O --> A
  A -->|"none: stop here"| P
  A -->|"numbers"| B
  B -->|"that it failed, or that<br/>a part is missing"| P
  B -->|"not said"| Q
  B -->|"a normal result"| C
  B -->|"nothing"| D
  C & D --> G
  G -->|"what is not so, or<br/>somebody acts on it"| F
  G -->|"an older value, an empty<br/>list, or not said"| Q
  G -->|"what is so, a default,<br/>or nobody acts on it"| P
  classDef i fill:#ffffff,stroke:#5f6368,color:#111111
  classDef s fill:#eceff1,stroke:#5f6368,color:#111111
  classDef q fill:#dbe9ff,stroke:#2f62c9,color:#111111
  classDef f fill:#fde2df,stroke:#c5221f,color:#111111
  classDef p fill:#dff3e4,stroke:#188038,color:#111111
```

The example is invented: the heading `Stock on the toy page` with the texts 1 *The toy page asks the stock service how many are left* and 2 *When the stock service does not answer, the page shows the toy as in stock*.

| Id and agent file | Exact question | Sees | Response format | Example answer | Where each result goes |
|---|---|---|---|---|---|
| FF1 `FF1-which-texts-tell-of-a-failure` | Which of Texts say what happens when something goes wrong? | `name`, `textsInside` | `{ numbers: [numbers] }` | 2 | numbers: FF2. None: pass |
| FF2 `FF2-what-the-one-who-waits-gets` | What does the one who waits for the result get in each of these cases? | `name`, `textsInside`, the numbers of FF1 | `{ cases: [{ number, gets: that it failed / that a part is missing / a normal result / nothing / not said }] }` | 2 a normal result | a normal result: FF3. Nothing: FF4. Not said: to consider. The others: pass |
| FF3 `FF3-what-the-result-says` | What does the result say in each of these cases? | `name`, `textsInside`, the numbers with *a normal result* | `{ cases: [{ number, says: what is so / a default / an older value / an empty list / what is not so / not said }] }` | 2 what is not so | what is not so: finding. An older value, an empty list, not said: to consider. The others: pass |
| FF4 `FF4-whether-somebody-goes-on` | Does somebody act in each of these cases as if the failed work was done? | `name`, `textsInside`, `users`, the numbers with *nothing* | `{ cases: [{ number, goesOn: yes / no / not said }] }` | not asked | yes: finding. Not said: to consider. No: pass |

- **Every question sees all texts**, and the chosen numbers beside them. In code the line that catches a failure and the line that returns the result are 2 lines, so the chosen lines alone would hide the failure.
- **Each case gives a finding of its own**, on the abstraction of the cited line, such as the row of a table. In a method, lines that follow each other are 1 case, and a question on a line beside a finding is left out.
- **All open cases of 1 abstraction make 1 question to the writer**, with 1 sentence for each kind of doubt.
- **The finding says:** `When something goes wrong, the one who waits gets a normal result that is not true: "{text}".` For *nothing*: `When something goes wrong, nobody learns it, and the work goes on: "{text}".`

### The exceptions of the judge

| Rule of `judge-prevention` on Fail Fast | How it is kept |
|---|---|
| A finding needs a result that claims what did not happen, or a made-up value that a reader takes as real | FF2 *a normal result*, then FF3 *what is not so* |
| A result that leaves out only what was lost, such as an empty field, is no finding | FF2 *that a part is missing*, or FF3 *what is so* |
| A missing input that gets the normal answer to its own question, such as an empty answer where nothing matches, is no finding | FF1 does not name it |
| A guard that returns in silence is a finding only where somebody acts on the work as done | FF4 |
| 1 handler turns every failure into an answer | FF2 *that it failed* |
| The failure must be logged with its source | left out: a log tells nothing to the one who waits, and a document seldom speaks of it |
| No handler for all failures is no finding by itself | the text says nothing of it, so FF1 names nothing |
| Remove Edge Cases on the same line | left out: this failure is not in the first release |

### What is known

- **On documents that shaped the questions** this form reports 0.3 of 10 clean lines. A newer form, which asks whether somebody goes on as if nothing was missing, reports 2 of 10, so it stays out (D524 ii).
- **On 12 unread documents, 1 run:** 5 of 6 due lines are findings and the 6th is a question. No clean line is reported, and an independent reader calls all 5 other findings wrong (section 18).
- **The aim that this form does not reach:** a null, an empty list, a default or no check fails only where somebody acts on what is not so. So an empty list and an older value stay questions.
- **The weakest point is FF1 on a guard with no failing branch**, such as work that runs only inside *if the order is valid*. No line says what happens otherwise, so FF1 may name nothing. The case `named-validity-check-wrapping-the-steps` tests it.

## 12. LI: 1 request for each item

State: **built, and in release 1**, with the repair of D524 (rr).

`LI.mjs` asks: does it send 1 request for each item, where 1 request takes all? The check is `LI/oneRequestForEachItem` in `AN/performance/looped-io/LI.mjs`. It runs on each abstraction that calls, reads or writes something else (the field `calls`, section 15). All calls of 1 caller go into 1 message.

```mermaid
flowchart TB
  O["<b>1 caller</b><br/>name and its calls, each with<br/>the text of its loop"]:::i
  subgraph R1["Stage 1"]
    A["<b>LI1</b><br/>How many requests does<br/>each of Calls make?<br/><i>1 choice for each number</i>"]:::q
  end
  subgraph R2["Stage 2: as needed"]
    B["<b>LI2</b><br/>What does each of<br/>these calls reach?<br/><i>1 choice for each number</i>"]:::q
  end
  subgraph R3["Stage 3, both at once"]
    C["<b>LI3</b><br/>How many items does the other<br/>side take in 1 request?<br/><i>words, then several / only 1 /<br/>1 is shown / not said</i>"]:::q
    D["<b>LI4</b><br/>What does each request<br/>do for its item?<br/><i>brings data / keeps data /<br/>an act with its own result /<br/>not said</i>"]:::q
  end
  G{"<b>Script</b><br/>decides for<br/>each call"}:::s
  F["<b>Finding</b><br/>1 request for each item,<br/>where 1 takes all"]:::f
  Q["To consider"]:::p
  P["Pass"]:::p
  O --> A
  A -->|"any other choice"| P
  A -->|"1 for each item"| B
  B -->|"a system for each item,<br/>the same program, or<br/>a thing with no program"| P
  B -->|"the others"| C & D
  C & D --> G
  G -->|"it takes several, or<br/>1 request for all<br/>can be built"| F
  G -->|"not known, or an act<br/>with its own result"| Q
  G -->|"its words say:<br/>only 1"| P
  classDef i fill:#ffffff,stroke:#5f6368,color:#111111
  classDef s fill:#eceff1,stroke:#5f6368,color:#111111
  classDef q fill:#dbe9ff,stroke:#2f62c9,color:#111111
  classDef f fill:#fde2df,stroke:#c5221f,color:#111111
  classDef p fill:#dff3e4,stroke:#188038,color:#111111
```

The example is invented: the caller `Night job` with the calls 1 `Payment service: GET /payments/{orderId} | inside: loop each order of the day` and 2 `Order table: reads all orders of the day`. The text says that the shop builds the payment service too.

| Id and agent file | Exact question | Response format | Example answer |
|---|---|---|---|
| LI1 `LI1-how-many-requests-each-call-makes` | How many requests does each of Calls make in 1 run of the work? | `{ calls: [{ number, requests: 1 for each item / 1 for each group of items / 1 for all items / only 1 item / not said }] }` | 1 is 1 for each item, 2 is 1 for all items |
| LI2 `LI2-what-each-call-reaches` | What does each of Calls reach? | `{ calls: [{ number, reaches: a system of its own for each item / a system of the same makers / a system of others / stored data / the same program / a thing with no program / not said }] }` | 1 a system of the same makers |
| LI3 `LI3-how-many-items-1-request-takes` | How many items does the other side take in 1 request? | `{ calls: [{ number, words: text, takes: several / only 1 / 1 is shown / not said }] }` | 1 is shown |
| LI4 `LI4-what-each-request-does` | What does each request do for its item? | `{ calls: [{ number, does: brings data / keeps data / an act with its own result / not said }] }` | 1 brings data |

LI2 also sees the texts of the source on the other side. LI1, LI3 and LI4 see only the name and the calls.

**How the script decides**, for each call, in this order:

| Case | Result |
|---|---|
| LI3 says *only 1*, and a script finds its words in the texts of this call | pass |
| LI3 says *not said*, so the text shows no request | to consider |
| LI4 says *an act with its own result*, such as a payment | to consider |
| LI3 says *several*, and a script finds its words in the texts of this call | finding |
| LI2 says *a system of the same makers* or *stored data*, and LI4 says *brings data* or *keeps data* | finding, because the makers can build 1 request for all |
| anything else | to consider |

- **The words of LI3 count** where they are a whole text of the call, or 3 or more words that stand in a row in 1 of its texts.
- **The second row is the repair after the final test** (D524 rr). Before it, 8 of the 10 wrong LI results there were findings on a text that shows no request.
- **The text of a loop does not decide.** `loop every 5 minutes` or `loop up to 3 tries` is no loop over items, so LI1 is asked there too.
- **1 caller gives at most 1 finding and 1 question to the writer:** `{name} sends 1 request for each item to {to}: "{text}".`

### The exceptions of the judge

| Rule of `judge-io-paths` and of the screen of I/O | How it is kept |
|---|---|
| Only a call that leaves the program counts, not a cache, a text of a query or a calculation | LI2 |
| Calls that run at the same time are still 1 for each item | LI1 asks for the count and not for the time |
| Where nobody can name 1 request for all, there is no finding | the last 2 rows of the table above |
| 1 request for all that must still be built counts too | LI2 *a system of the same makers* or *stored data* |
| A request that each item seems to need is a finding held low | LI4 *an act with its own result*: to consider |
| The other side takes only 1 item, and the waste stands | **changed:** where the source says so, the check passes, because then no known other way exists (D524 o) |
| Several loops that reach 1 call make 1 finding | the script, by caller |
| 1 composed call in place of a chain of calls to 1 service | left out: no loop stands there, so it needs a question of its own |
| Repeated Retrieval and Excess Retrieval | left out: other failures, not in the first release |

### What is known

- **Stored runs of the judges, before the move:** the 7 failing cases were found in each of 4 suites, 28 of 28, and no clean line was reported. There a script finds the loops and the paths, and the judge only reads them.
- **On 12 unread documents, 1 run:** 1 of 6 due lines is a finding, 4 are questions and 1 is missed. 1 clean line is reported, and an independent reader calls 8 other results of LI wrong (section 18).
- **LI mostly asks.** 3 of the 4 questions stand where the text shows a request for 1 item and does not say who builds the other side.

## 13. LD: a business rule decided in the wrong part

State: **built, and in release 1** in the form of D524 (ii), with the repair of D524 (rr).

`LD.mjs` asks: does a screen, or a part that only passes data on, decide a business rule? The check is `LD/ruleInTheWrongPart` in `AN/design/leaked-details/LD.mjs`. It runs on each decision that the source states, as chain 1 of IM does.

```mermaid
flowchart TB
  O{"<b>Script: 1 decision</b><br/>does the source give<br/>its decider?"}:::s
  A["<b>LD1</b><br/>Who works out the answer<br/>of Decision?<br/><i>who, works it out / only uses it /<br/>nobody is named</i>"]:::q
  B["<b>LD2</b><br/>What is Who?<br/><i>1 of 5 choices</i>"]:::q
  C["<b>LD3</b><br/>What does Decision settle?<br/><i>1 of 6 choices</i>"]:::q
  D["<b>LD4</b><br/>Do people see a way<br/>to start the act?<br/><i>under a condition / by role<br/>alone / no way is named</i>"]:::q
  F["<b>Finding</b><br/>a screen or a part that passes<br/>data on decides the rule"]:::f
  Q["To consider"]:::p
  P["Pass"]:::p
  O -->|"no"| A
  O -->|"yes: LD1 is not asked"| B
  A -->|"a name"| B
  A -->|"nobody works it out, and<br/>a sentence follows"| D
  A -->|"nobody is named,<br/>and none follows"| P
  B -->|"holds business rules,<br/>a person, not said"| P
  B -->|"a screen, or a part<br/>that passes data on"| C
  C -->|"a business rule, and who<br/>does not only use it"| F
  C -->|"whether an act<br/>is offered"| Q
  C -->|"everything else"| P
  D -->|"under a condition"| Q
  D -->|"the others"| P
  classDef s fill:#eceff1,stroke:#5f6368,color:#111111
  classDef q fill:#dbe9ff,stroke:#2f62c9,color:#111111
  classDef f fill:#fde2df,stroke:#c5221f,color:#111111
  classDef p fill:#dff3e4,stroke:#188038,color:#111111
```

The example is invented: the decision *The returns page refuses a return after 30 days*.

| Id and agent file | Exact question | Sees | Response format | Example answer |
|---|---|---|---|---|
| LD1 `LD1-who-works-out-the-answer` | Who works out the answer of Decision? | `headingPath`, `path`, `decision` | `{ who: text, does: works it out / only uses it / nobody is named }` | returns page, works it out |
| LD2 `LD2-what-the-decider-is` | What is Who? | `decider`, `pathOfTheDecider`, `textsOfTheDecider` | `{ is: a screen / a part that passes data on / a part that holds business rules / a person / not said }` | a screen |
| LD3 `LD3-what-the-decision-settles` | What does Decision settle? | `headingPath`, `path`, `decision` | `{ settles: whether an entered value is allowed / who somebody is / whether an act is offered / how something looks / how the work runs / a business rule }` | a business rule |
| LD4 `LD4-how-the-act-is-offered` | Do people see a way to start the act that Decision allows? | `decision`, `sentenceAfterTheDecision` | `{ offered: under a condition / by role alone / no way is named }` | not asked |

- **LD4 is for an act that is offered under a condition while nobody is named who works the condition out.** An invented example: *A customer may cancel until the parcel leaves. The order page shows a button for it.* The result is a question to the writer: `Which part works out the condition by which the act is offered?`
- LD4 is asked only where LD1 names nobody who works it out, and where the next sentence of the same paragraph states no decision of its own. It runs at the same time as LD2.
- **An offered act is a question in every case.** Before the final test, LD3 could give a finding for it where a screen decided the condition. D524 (rr) made it a question.
- **The finding wins over the question.** Where the chain LD1 to LD3 gives a result, LD4 is not read.
- **`decider`** is the name of LD1, or the decider that the source gives. With no abstraction of this name LD2 sees only the name.
- **LD1 is not IM7.** IM7 asks for several places and sees the other decisions. LD1 asks for 1, so it is another prompt and has its own id.
- **The finding says:** `{who} decides "{decision}", and it is {a screen / a part that passes data on}.`

### The exceptions of the judges

| Rule of `judge-leaked-details` and `judge-entry-boundary` | How it is kept |
|---|---|
| A check whether input is well formed is translation | LD3 *whether an entered value is allowed* |
| What to show, in which order and in which format is no business rule | LD3 *how something looks* |
| A caller that compares a status only to offer an act, which the owner decides again | LD3 *whether an act is offered*, or LD4: a question to the writer |
| A line that only uses the answer of the owner | LD1 *only uses it* gives no finding |
| A name of a folder never decides what a part is | LD2 sees what the source says about the part |
| A core operation that takes its own output back, and a rebuilt value | left out: each needs 2 operations beside each other, which only code shows. The judges keep them |

### What is known

- **On documents that shaped the questions** this form finds 6.7 of 8 and reports 0 of 13 clean lines. A form with 3 short questions has 6 of 8 and 1 of 13, so it stays out (D524 ii).
- **On 12 unread documents, 1 run:** all 6 due lines are found and 3 clean lines are reported. Of 3 other findings an independent reader calls 1 right and 2 wrong (section 18).
- **The hard case** is a rule that decides what a page shows, such as extra goods for 1 region. LD3 must tell a rule from a look there.

## 14. The values of a closed set in UP

State: **built by D524 (o), with no measure of its own.** There is no new question and no new id, and section 4 stays as it is. The set is 1 abstraction, each value is an inner abstraction, and UP judges the list.

- **From code the list is there already:** the values of an enum are fields of its type, so they stand in `publicFields`.
- **From a document the readers add them:** each value is an inner abstraction, with its description as its visible part where the source gives 1, and its line stays a statement of the set, so PF still has something to read. A closed set is an `enum` of GraphQL, `CREATE TYPE … AS ENUM` of SQL, the list of a SQL column that is an `ENUM` or that a `CHECK … IN` names, an `enum` in a code block (in Python a class of `Enum` or `Flag`), an `enum` or `enumeration` in a class diagram and `enum` in a schema of a contract. The value `null` of a contract is no abstraction.
- **A value joins no equal name elsewhere**, by the rule for a member of a schema (D523 n).
- **The states of a state diagram** are the values of a set where 2 or more states at its top level all stand in that 1 set and in no other set.
- **A set with 1 value is not asked**, because UP needs 2 inner abstractions. That is right: the number of values decides nothing.
- **An unknown case** answers the same question as the other values, so it is no finding (D443). No question and no script protects it, and 2 clean cases test it: `unknown-stock-mapped-at-the-edge` and `unknown-region-named-on-the-region`.
- **Guess, not a measure:** 30 to 60 of 100 found. A strange value is a single detail, and in the plugin the form on Haiku finds 3.7 of 9 single details. UP3 is the question most likely to find it, and 1 entry alone of UP3 now needs a second question.
- **Not read as values:** values in a cell or a sentence, such as *open, paid or lost*, the list of a `NOT IN`, and the states of a state diagram that fit no 1 set, which have no whole with a name.

## 15. What the checks share

### What the extraction must deliver

All fields are built.

| Field | From a document | From code |
|---|---|---|
| `textsInside`, numbered; FF | for a heading: its own sentences, the texts of its items and cells with the name of the row, and the messages of its diagrams with the text around them. Never the lines under another heading | the lines of the body of a method |
| `users`, numbered; FF4 | each abstraction with a relation to this one, and the text of the relation | the methods of the same file that call it, up to 12 lines each |
| `calls`, numbered; LI | each `calls`, `reads` and `writes` relation of the abstraction: the target, the text, and the text around it | each call that a loop reaches, with the line of the loop, 1 example path and the line that leaves the method, from the enrichment of the loops through the method |
| `decision`; LD | as for IM | each line that decides in a method of an in or out folder, and each read place marked `decision` of an entry boundary |
| `sentenceAfterTheDecision`; LD4 | the next sentence of the same paragraph, where it states no decision of its own | none |
| `textsOnTheSides`; LI2 | what the source says of the 2 sides of a call | the same |
| `writersUnderTheirHeadings`; IM10 | each writer with the headings that it stands under | none |
| `possibleKeepers`; IM11 | the abstractions that the sentences on the data name | none |
| `decider`; LD | a column `owner` or a relation *owns* on the decision, where the source has one | the method that holds the line |

- **Each line keeps its own abstraction and its place**, so a finding cites the line and stands on the right abstraction.
- **On code LD has almost nothing to read.** Of the 147 code cases of the half for tuning only 6 abstractions carry a decision, and a run that asks only the lines of the case leaves all 6 out. A run on the whole of the 3 cases that hold such a decision asks LD 6 times.
- **`textsOfTheDecider` can hold a text about something else.** It takes every statement under the heading of the decider, so a rule that stands there and names another part comes along. A free run on an invented document shows it.
- **In a document only a heading gets `textsInside`**, so a failure table is 1 call and not 1 call for each row. In code only a method has a body. This is what they hold and no scale.

### The text of `loop`, `par`, `alt` and `opt`

The readers of Mermaid and PlantUML read these lines:

- **The message carries `around`**: a list of `{ word, text }` from the outermost to the innermost, such as `loop` with *each order of the day*. The branches `else`, `and` and `option` carry their own text in place of the first one. The reader only copies the text and never says that something repeats.
- **An answer arrow becomes a text and no relation**, also outside a loop. FF needs it, because an answer such as *order placed* in an `alt` branch is exactly what the one who waits gets.
- **An empty condition is no error:** `around` then holds the word alone.
- The same words of PlantUML go the same way.

### 2 checks see the same

The report of the small questions joins across the checks, in `RS/report/ReportEntries.mjs`, and `findings.json` keeps every finding apart. The script of a check says by `joinsTheEntryOf` whose entry it joins: LD joins the entry of `IM/decisionInSeveralPlaces`, and `PF/misplacedInnerPart` joins the entry of UP. FF, LI and LD have `keepsItsOwnEntry`, so no other join touches them.

| Both see | What the report shows |
|---|---|
| IM chain 1 and LD on 1 decision | 1 entry. IM leads, because it names all places, and the entry also names LD and its decider. Where IM gives only a question to the writer, LD leads |
| UP and chain 2 of PF on 1 value or 1 entry | UP leads, and the entry also names PF |
| PF and FF on 1 text | both stay: a wrong name and a hidden failure are 2 failures with 2 repairs |
| FF and LI on 1 call | both stay |
| IM and FF on 2 texts that tell 2 outcomes of 1 failure | both stay |

An entry that names 2 failures counts for both in a grade, so an eval line on either failure is met.

### The calls

Counted on the stored files of 18 eval documents: a mean document has 16.6 headings or parts that a reader opens, 17.7 decisions and 13.7 callers, and 159 calls for the checks of version 8, before FF, LI, LD and the flow of UP of today. This table was made before the final test. The calls after the first question are a **guess**, and it leaves out LD4, LI4 and UP20. The final test cost about $0.24 for 1 document, the reading included (section 18).

| Check | First question, mean (least to most) | With the exits, guess | With no exits |
|---|---|---|---|
| FF | 16.6 (9 to 39) | about 20 | 66 |
| LI | 13.7 (5 to 25) | about 18 | 41 |
| LD | 17.7 (5 to 41) | about 24 | 53 |
| UP on closed sets | 0, no eval document has one | 1 to 5 for each set | 5 for each set |
| Together | 48 | about 62 | 160 |

- About 62 calls more are 39 percent more calls, and about $0.03 for a document at $0.00047 a call. The time does not grow: 3 stages are the most that other checks already need, and the calls of a stage run at once.
- **On code:** a case has 4.8 methods on the mean, so FF makes about 5 to 7 calls. LI and LD run only where `plan` gathers a path or a deciding line, with 1 to 3 calls each.

### The cases that test them

`review/` and `abstraction-review/` are the 2 folders of `plugins/laminar/evals/`. No case is changed here.

| Check | Test it as they are | Carry over into a document case | Missing |
|---|---|---|---|
| FF | failing: `charge-failure-dropped-behind-a-paid-receipt`, `zero-price-summed-into-an-invoice`, `silent-return-on-an-invalid-order`, `named-validity-check-wrapping-the-steps`. Clean: the 11 cases that forbid Fail Fast | the first 2, and clean `missing-price-left-blank-in-a-price-list`, `empty-list-returned-when-no-calendar-is-published`, `product-page-without-a-failed-delivery-estimate` | a failure table with 1 bad row among good ones; an `alt` branch whose answer arrow says success |
| LI | the 7 failing cases `looped-*`, `io-added-under-a-loop-above` and `full-order-fetched-for-each-status`, 5 of them with clean lines | `full-order-fetched-for-each-status`, `looped-io-in-python` | a `loop` over time or tries, clean; a `par` over items, failing; a called system that says it takes only 1 item, clean |
| LD | failing: `adapter-decides-a-business-rule`, `decision-across-an-entry-boundary-on-imported-constants`, `decision-and-free-text-code-across-an-entry-boundary`. Clean: `adapter-only-checks-and-maps-the-input` | the first and the clean one | a page that only offers an act, clean; a rule that only a screen knows, failing; a rule with a person as its decider, clean |
| UP on closed sets | failing: `reply-word-among-stock-values`, `stock-data-presence-among-stock-values`, `order-cancelled-among-payment-status-values`, `partner-code-among-order-status-values`. Clean: `storage-kind-of-one-value-in-export-settings` and the 2 on an unknown case | the same as a GraphQL `enum` | a clean set of 4 or more values in a document |

- **The other 7 cases on Leaked Details** are about a core operation and a rebuilt value. The small questions do not check these, so a grade must name them as not checked and never as passed.
- **A question to the writer does not meet a line that expects a finding.** `silent-return-on-an-invalid-order` shows no caller, so FF4 may answer *not said* there.
- **The confirming half is no longer unread for these checks.** The architect read cases of both halves to find the exceptions. So a count on them flatters the questions, and new cases are needed for a clean measure.
- 3 eval documents hold lines on these failures: `api-design-of-a-bicycle-workshop`, `arch-spine-of-a-fabric-shop` and `solution-design-of-a-toy-shop-returns`. In every other document a right finding of FF, LI or LD counts as unlisted.

## 16. REST contracts between services

State: **built by D524 (p), with no measure of its own.** The code of the reader fixes the form of the model. This section gives the goal, the model as the architect sees it, and what the questions do with it.

**The goal:** a contract gives abstractions, so the questions on names, parts and decisions judge it like a GraphQL schema. The readers take the blocks marked `http` or `rest`, `json`, `jsonc` or `json5`, and `yaml`, `yml`, `openapi` or `swagger`.

- **The model:** an endpoint, named by its method and path. Inside it stand its parameters, its headers that are no header of the protocol, its request and its response of each status, and inside those the fields. A named schema is 1 abstraction, and each endpoint that uses it depends on it. The values of an `enum` are inner abstractions (section 14). Types, required marks and bounds are limits; a summary or a description is what the source says of the thing.
- **The list parameters, request, response comes from the form**, so the endpoint carries the mark `listedByATemplate` and UP asks nothing about it. UP asks about the fields of a schema. Where the fields of an example body stand directly in the endpoint, it carries no mark, and its parameters, request and responses carry `notListedAsAPart`, so UP sees only the fields of the body.
- **The link:** an arrow, a heading, a table row or a code span with the same method and path names the same endpoint. A query, the names of the path parameters, a `{{host}}` variable and a slash at the end do not count. A written host counts, because 2 hosts can be 2 services: the path with a host and the same path without 1 give a possible pair and no join. A path that differs by a prefix, such as `/v1`, is listed as a name that may be 1 thing and never joined. An arrow gives a call to the other service and a dependency on the endpoint.
- **An example body** has fields but no name of its own. It belongs to the 1 endpoint of the part directly above it, or of the text under the same heading. Where that text names a status or a response, the fields stand in that part of the endpoint. With no endpoint or 2, it is listed as not read.
- **YAML:** read are mappings and lists by indentation, lists and mappings in brackets, quoted and plain values on 1 line, and blocks with `|` and `>`. Not read, and listed, are comments, anchors and aliases, tags, directives and a second document in 1 block. A block with tabs as indentation or with an indentation that is not clear is not read as a whole. A reference to another file is not followed.
- **A URL is listed and not opened.** To read the document behind it, the user must give it as a further local file. Opening it by itself would need the network, a sign-in, a frozen copy with its hash and the yes of the user.

| Question that works on a contract with no change | What it judges there |
|---|---|
| PF1 to PF4 | the name of a field or an endpoint against its description |
| UP1 to UP5 and UP20 | loose fields of 1 thing in a schema, and a strange value of a closed set |
| IM1 to IM7 | a limit in a description against the same limit in the text |
| FF1 to FF4 | a response with a good status that describes a failure |
| LI1 to LI4 | a call in a loop. LI3 would gain most from an endpoint that takes several ids, but its message does not show the parameters of the endpoint |

**What a new question would add, not in the first release:** 2 places that state another shape of the same contract. A script finds the fields that differ. The 1 thing it cannot know is whether a place shows the whole contract or only an example: *Does this place show all fields, or only some?* A call to an endpoint that the stated contract does not hold needs no question, only a script.

## 17. How a flow is tuned as a whole

State: **history.** This section shows how the flow of UP was tuned up to its first paid measure. The form that ships stands in section 4, and the later rounds stand in [analysis-unnamed-part-failure.md](analysis-unnamed-part-failure.md). By D524 (v) the questions of 1 failure and the script that joins them are tuned as 1 flow, and that rule still holds. *Present flow* below means the older flow, where UP1 ran first and could end the check. *Built* and *not built* below tell the state of that day.

### The flow of UP that was proposed first

State: **measured, not chosen.** This is join I. With the new texts it frees 17 clean lists and loses 14 right ones, so it does not go in (*The first paid measure*).

All questions ran at the same time, and U20 beside them. A group of UP2 to UP5 was enough alone. A group of UP1, and a group of 2 or more of U20, needed another question that names 1 of its entries.

- **Example that passes, stored:** `Order` with a shipping address and a billing address. UP1 puts the 2 addresses together in 3 of 3 runs, and no other question names them. Today this is a finding. In the proposed flow it passes, as the book has it.
- **Example that stays a finding, stored:** `Order` with `shippingStreet`, `shippingCity` and the other loose fields. UP2 and UP3 name them, and each is enough alone.
- **Why no exit after UP1:** the exit never finds more. It saves at most $0.036 of $0.079 on 85 cases, and no later question can take a wrong UP1 back.
- **What it loses:** a failure that only UP1 sees. In the lab 7 lists are found only by UP1 in 2 or more of 3 runs. So the measure compares this flow with the form where every answer is enough.

### The joins, counted on stored answers

The count called no model. It reads the lab, where each question was asked on each of the 85 lists of the tuning half in 3 runs. Each cell gives failing lists found, of 40, and clean lists reported, of 45, as the mean of 3 runs.

| Join | Found / clean | Folder | Class | Method |
|---|---|---|---|---|
| A. Present: UP1 stops, then 1 of the others is enough | 24.3 / 11.3 | 14.0 / 1.0 | 5.0 / 6.3 | 5.3 / 4.0 |
| B. All at once, 1 is enough | 28.3 / 11.3 | 15.3 / 1.0 | 7.3 / 6.3 | 5.7 / 4.0 |
| C. All at once, 2 must name the same entry | 19.3 / 1.3 | 10.3 / 0 | 4.7 / 1.0 | 4.3 / 0.3 |
| D. All at once, 2 must name mostly the same entries | 15.3 / 1.0 | 8.3 / 0 | 4.0 / 1.0 | 3.0 / 0 |
| E. All at once, only UP1 needs a second | 24.3 / 4.0 | 12.3 / 1.0 | 6.7 / 1.7 | 5.3 / 1.3 |
| F. All at once, UP1 and UP4 need a second | 22.7 / 4.0 | 10.7 / 1.0 | 6.7 / 1.7 | 5.3 / 1.3 |
| G. A clear UP1 stops, else as E | 23.7 / 9.7 | 13.3 / 1.0 | 4.7 / 4.7 | 5.7 / 4.0 |
| I. As E, with U20 as a second voice, 2 entries or more | 26.7 / 4.3 | 14.0 / 1.0 | 7.3 / 1.7 | 5.3 / 1.7 |

- **How far this holds:** the lab put the question after the list and gave UP4 and UP5 no solved example. UP2 saw only the entries that the question that left gave. UP1, UP4 and U20 saw the methods and the fields of a class in 1 list, and the count cuts their groups to 1 list. That cut is an estimate. No text is the present one. The first paid measure asked the present texts and did not repeat these numbers.
- **The plugin runs say less.** There A and B find 24.0 and 24.3 with 2.3 clean, and E finds 15.7 with 0, because UP1 had no second question on most lists. So they cannot judge E.
- **No join is chosen by this count.** Chosen on 1 half of the cases and counted on the other, 400 times, the joins A to G find 54 of 100 and report 7 of 100 clean lists. With I beside them it is 62 and 9, and with 8 forms that use U20 or U21 it is 64 and 12. By the score, found less 2 times clean, these are 40, 44 and 40. So 1 more join helps a little, and more joins to choose from take the gain away.

### Which earlier questions join the flow

The questions marked *worth another try* in the evidence file were counted beside the 5, on the same 85 lists. *Alone* gives found and clean of the question by itself. The other columns give what it adds in run 1, 2 and 3.

| Question | Alone | Added beside B, found / clean | Added beside E as a second voice, found / clean | Into the first measure |
|---|---|---|---|---|
| U20, 1 smaller thing that nothing here names | 13.0 / 7.0 | 3 3 4 / 5 1 5 | 3 3 2 / 1 1 1 | **yes**, as a second voice |
| U21, 1 takes several (`TAKES`) | 5.7 / 2.0 | 1 1 0 / 1 1 2 | 3 2 0 / 0 1 1 | no: 1 list more, and 1 clean list more |
| U23, remembers as 1 part | 13.7 / 7.0 | 0 1 1 / 1 3 2 | 3 4 2 / 4 3 4 | no: finds the lists of UP1 again |
| U35, piece of another | asked on 30 lists | 0 0 / 2 1, 2 runs | 0 0 / 0 0, 2 runs | no: adds no list |
| U1, SLAP asked directly | 7.3 / 13.0 | 2 0 3 / 10 7 8 | 1 1 3 / 1 4 1 | no: loud |
| U1 with the sentence of the book | 6.0 / 7.7 | 1 1 4 / 5 4 5 | 2 3 3 / 1 3 1 | no: 1 steady list more |
| U22, always come together | 16.3 / 22.7 | 3 3 5 / 13 14 13 | 5 5 3 / 6 6 7 | no: loud |
| U36, belongs to Name | 12.3 / 17.0 | 8 4 6 / 12 9 12 | 5 2 3 / 2 1 2 | no: adds the most, and the most wrong |
| U37, for 1 part of Name | 17.0 / 18.3 | 5 1 6 / 14 13 9 | 5 1 3 / 4 4 3 | no: loud |
| U38, piece of another in the list | 6.3 / 3.0 | 0 0 2 / 1 2 2 | 2 1 0 / 1 0 0 | no: adds no steady list |

- The row of U20 as a second voice counts groups of 1 entry too. With 2 entries or more, by the majority of 3 runs, it adds 2 failing lists and 1 clean one to E.
- U20 was picked out of 10 questions on lists that shaped it, so its gain must show again on new answers.

### Which known fault needs which repair

| Fault on a list that the book calls simple, or a miss | What repairs it | Is a new wording needed |
|---|---|---|
| 2 addresses in `Order`; first and last name in `Customer`; a method that reads and saves the stock | the join: only UP1 reports them | no |
| The same 2 addresses, put in 1 place by UP4 | join C, or join F for UP4 alone. No stored answer of UP4 shows this fault | not until the measure shows it |
| A method of another area among the methods of a service, missed by UP1 | the flow: UP3 asks where each belongs | no |
| `customerId` in `Order` read as a detail | nothing in the flow, because UP2 or UP3 alone is enough | yes, UP2 and UP3, by D521 (b) |
| A list whose name says the kind, such as `Orders` with Create, Get and List | nothing in the flow, because UP2, UP3 and UP4 can each report it | yes, UP2, UP3 and UP4, by D521 (c) and (cc). The 2 examples of UP4 change with it |
| UP3 reads *where* as the code that carries it out | nothing in the flow | yes, UP3 |
| 1 entry alone for its part, such as 1 guard | nothing in the flow, because UP2 or UP3 alone is enough | yes, UP2 and UP3, by D521 (cc): an entry that is the whole of its part passes |
| 2 lines of a basket, add and remove, put together by UP1 and UP4 | not E, because 2 questions agree | yes, by the same rule on the name that says the kind |
| A name that joins 2 things that belong together, such as returns and refunds, reported by UP5 | nothing in the flow | yes, UP5, by D521 (cc) |
| All entries of a list are details of 1 other thing | no question and no join: the script drops a group that is the whole list. By D521 (cc) it must count, except for an interface with its implementations | no: the script changes. This is not built yet |

The texts of UP1 that only remove borderline examples, explain the form of the message or put the answer in another order change the call. They go in before the first paid measure, because a later edit makes the paid answers useless for a comparison.

**What the group that is the whole list changes in the joins:** with it, A and B report 12.3 clean lists in place of 11.3, G reports 10.7 in place of 9.7, and C, D, E, F and I report the same as before. The new wrong reports are the folder `service` with 3 services for orders and 1 chain of calls, and only UP1 makes them. So the script may count such a group only together with a join where UP1 needs a second. No failing list of the 85 has this form, so the count shows the price and not the gain, and the measure needs lists of this form.

**Lines that count neither way**, by D521 (bb). They are asked and graded neither as found nor as wrong. The measure fixed these 4 before the first answer. No case is changed here. The last 2 columns give in how many of 3 runs the flow reports the list.

| Case, class | What stands alone | Line today | Present flow | New texts, join B |
|---|---|---|---|---|
| `empty-gift-message-kept-bare`, `Order` | `customerName`, 1 fact of the customer | must not be reported | 0 | 0 |
| `paid-time-set-when-the-order-is-paid`, `Order` | `paidAt`, 1 fact of the payment, with its act `markPaid` | must not be reported | 3 | 1 |
| `order-holds-the-last-support-call`, `Order`, the fields | `lastSupportCall`, 1 fact of the support call | must be reported, and marked as doubtful | 2 | 0 |
| `thing-type-holds-whether-its-mail-was-sent`, `VegBox` | `isSubscriberNotified`, 1 fact of a mail, with its act `markSubscriberNotified` | must be reported, and marked as doubtful | 3 | 3 |

- `paid-time-beside-the-payment-transactions` is not one of the 4. The payment transactions stand beside `paidAt`, so (bb) does not fit word for word, and the measure counts it as a list that must be reported, with a doubtful line. Every flow that finds it names `paymentTransactions`, `paidAt` and `recordPayment`, and the line names `paidAt` alone.
- The methods of the `Order` with the support call are a list of their own with no line, so they count nowhere.
- `one-field-of-the-customer-on-a-rental` stays a failure, because `customerId` says which customer it is and `birthday` says more of that customer.

### The first paid measure

State: **done on 2026-12-26, no gain by the rule fixed before the answers.** All questions were asked on every list, with no exit and no condition, 3 times: 3,960 calls and a smoke of 132 calls, $1.61 with the sessions, about $0.00039 for each call. 120 lists of 103 cases, all of the tuning half: 46 must be reported, 68 are clean, 4 count neither way and 2 have no line.

*New texts* are the corrected texts of UP1 to UP5. *Right details* means that the finding names the entries of the line. Each cell is the mean of 3 runs. The last column is won less lost lists with right details, by the majority of the runs, against the present flow.

| Flow | Clean reported, of 68 | Found, of 46 | Right details, of 46 | Lists that change between runs | Clean freed | Right won and lost |
|---|---|---|---|---|---|---|
| Present flow | 23.3 | 42.3 | 33.7 | 51 | | |
| Present texts, join B | 25.3 | 42.3 | 36.3 | 56 | 0, and 1 added | 5 and 1 |
| Present texts, join C | 3.7 | 24.0 | 20.0 | 26 | 21 | 2 and 16 |
| Present texts, join E | 21.0 | 37.7 | 32.0 | 48 | 3 | 4 and 5 |
| Present texts, join I | 21.3 | 39.0 | 33.3 | 49 | 2 | 4 and 3 |
| New texts, join A | 10.7 | 36.7 | 25.0 | 37 | 17, and 1 added | 2 and 11 |
| New texts, join B | 10.7 | 36.7 | 27.0 | 40 | 17, and 1 added | 3 and 11 |
| New texts, join C | 2.3 | 20.7 | 14.0 | 23 | 22 | 1 and 24 |
| New texts, join E | 8.0 | 30.7 | 21.7 | 38 | 18 | 2 and 16 |
| New texts, join I | 8.3 | 33.3 | 24.3 | 36 | 17 | 3 and 14 |

- **The new texts free 17 clean lists and lose 11 to 14 right ones.** The rule asks for 6 lists net with nothing lost on the other side, so no pair is a gain.
- **The best number is no choice.** Chosen on 1 half of the cases and counted on the other, 400 times, the 10 pairs give a score of 0.271, where the best pair on all lists has 0.327. The choice falls on join C with the present texts in 261 of the 400 splits, and that pair finds 52 percent.
- **The count on the lab answers did not hold.** There join E freed 8 clean lists. Here it frees 3 with the present texts, because UP3 alone reports 15.7 clean lists, and E lets UP3 report alone.

### Why the new texts lose lists

14 lists are right in most runs of the present flow and not with the new texts and join B or I. 11 of them are lost with join B and all 14 with join I. All sentences of a text changed at once, so the answers show which question changed, and the sentence is the reading of this document and no measured fact.

| Cause | Lists | Question that changed | Sentence behind it | Real loss |
|---|---|---|---|---|
| Name says a kind of thing | 4: `zoo-app-jobs`, `utils` with `HttpClient`, `config` of the waiting list, `discount` with its facade | UP1 on the jobs, UP3 on `utils` and `config`, UP4 on `discount` | *Where Name says a kind of thing, and every entry is a thing of that kind* | `config` and `discount`: yes. The jobs and `utils`: the line is in doubt |
| 1 entry alone for its part | 2: `isAddressComplete` in `OrderPlacementService`, `remote` in `service` | UP3, from another place to `here` | *the only one in the list for its part, and is that whole part* | the address check: yes, because it is a small piece of the address. `remote`: in doubt |
| Name says a thing and the entries are acts | 1: `WateringPlan` with 2 weather readings | UP3 in 3 of 3 runs, UP1 in 1 | *every entry is an act on that whole thing* | yes, because the 2 acts are on the weather |
| UP4 finds no schema | 1: `admission` with `Patient` and `Ward` | UP4, from 2 runs to 1 | the 2 examples and the 2 sentences that answer `none` | yes, but the present text finds it in 2 of 3 runs only |
| The details differ by 1 entry | 4: `registerCustomer`, `placeOrder` with the total, `reminders`, `api` with its serializers | UP1 leaves out `Customer` or takes in `execution`; UP4 and UP1 leave out the total; the script keeps the larger part | *Leave out an entry that holds the thing*; *2 values of the same kind*; the rule that a part inside a larger one goes | no: every one is still reported in 3 of 3 runs |
| Only the join | 2: `findBerths`, `service` with 2 solver services | none: UP1 names them, and join I asks for a second | none | the line of `findBerths` is marked as doubtful, and the one of the services is in doubt |

- **So 5 of the 14 are real losses**, 4 differ by 1 entry that a reader can defend, and 5 rest on a line that is in doubt.
- **UP1 pays most for its new text.** With the present UP1 and the other new texts, join B wins 5 lists back, loses 2, adds 3 clean ones and frees 1. With the present UP3 it wins 6 back and adds 10 clean ones. With the present UP4 it wins 3 back and adds 4 clean ones. UP2 changes nothing.
- **UP2 and UP5 are nearly silent.** Without UP2 the flow loses no list with join B. Without UP5 it loses 1.

8 clean lists are still reported in most runs with the new texts and join B:

| Cause | Lists | What repairs it |
|---|---|---|
| The input: `return plots` and `Select` stand as entries with no word on what they do | 2: `CreateInvoices`, `CreateOffers` | the reading of a chain of calls, no wording |
| UP3 puts the only folder beside 1 class into that class or into another place | 2: `glazebatch` with `calculation`, `controllers` with `certificates` | a second voice for UP3 |
| UP3 puts an act into the value that it sets, and UP1 joins the 2 | 2: `Review` with `reply` and `answer`, `Product` with `reviews` and `addReview` | the new sentence of UP3 on what an entry is for. The present UP3 never does this |
| UP1 joins the whole list | 1: `LessonService` with `getLesson` and `getLessons` | the script: a group that is the whole list needs a second. Without such groups the flow reports 1.7 clean lists fewer and loses nothing, because no list of the 120 fails in this form |
| No steady cause | 1: `calculateDiscount`, with other entries in each run | repeats |

### What repeats bring

2 votes were counted on the 3 stored answers. *Before the join* keeps an entry that a question names in 2 of its 3 answers, and puts 2 entries together where 2 answers do. *After the join* does the same with the 3 results of the flow. A voted flow has 1 result here and no spread, so a difference of 1 or 2 lists says nothing.

| Flow | 1 time: clean, found, right | Vote before the join | Vote after the join |
|---|---|---|---|
| Present flow | 23.3, 42.3, 33.7 | 21, 43, 35 | 22, 43, 33 |
| Present texts, join A | 25.3, 42.3, 33.0 | 22, 43, 34 | 23, 43, 33 |
| Present texts, join B | 25.3, 42.3, 36.3 | 22, 43, 39 | 23, 43, 36 |
| Present texts, join C | 3.7, 24.0, 20.0 | 2, 24, 21 | 3, 24, 18 |
| Present texts, join E | 21.0, 37.7, 32.0 | 19, 38, 34 | 20, 38, 31 |
| Present texts, join I | 21.3, 39.0, 33.3 | 20, 40, 36 | 21, 40, 33 |
| New texts, join A | 10.7, 36.7, 25.0 | 7, 35, 25 | 8, 36, 26 |
| New texts, join B | 10.7, 36.7, 27.0 | 7, 35, 26 | 8, 36, 27 |
| New texts, join C | 2.3, 20.7, 14.0 | 3, 17, 12 | 2, 18, 12 |
| New texts, join E | 8.0, 30.7, 21.7 | 6, 28, 21 | 6, 29, 21 |
| New texts, join I | 8.3, 33.3, 24.3 | 6, 31, 23 | 7, 32, 24 |

- **A vote removes some wrong reports and finds nothing new.** With the new texts and join B it takes 3 to 4 of 10.7 clean lists away. No voted pair is a gain by the rule.
- **A vote before the join is the better place.** Chosen on 1 half and counted on the other, the score is 0.310 with it, 0.271 with no vote and 0.252 with a vote after the join.
- **The steady faults stay.** A vote cannot repair a question that errs in every run, and most of the loss is of that kind.
- **The cost is 3 times the calls:** 15 for each list in place of 5, or about $0.05 in place of $0.02 for a document of 8.8 lists. By D524 (k) each question is asked 1 time, so a vote needs a ruling.

### Mixed flows, as hypotheses

These 3 were named after the answers were read, so each is a hypothesis from these lists and no result. Each rests on a cause above.

| Hypothesis | Cause | 1 time: clean, found, right | Vote before the join |
|---|---|---|---|
| M1. UP1 of today, the 4 others new, join B | the kind sentence and the act sentence stop the question that groups | 13.3, 37.7, 29.7 | 9, 38, 30 |
| M2. UP1 and UP4 of today, the 3 others new, join B | the same sentences stop UP4 | 16.3, 39.0, 31.0 | 12, 40, 32 |
| M3. As M1, and a group of UP3 counts only where another question or UP20 names 1 of its entries | UP3 alone makes the steady wrong reports on folders | 9.3, 34.7, 26.3 | 5, 35, 27 |

- **The split count:** with these 3 beside the 10 pairs, the score is 0.256 with no vote, less than the 0.271 without them, and 0.335 with a vote before the join, more than the 0.310 without them. The splits choose M3 78 and 166 times of 400.
- **Free choice of a mix fits the lists.** With all 160 mixes of 5 questions, 2 texts and 5 joins, the score falls to 0.236 and 0.252.
- M3 is a sixth join, so it waits for lists that did not shape it.

### How far each flow is from the target

The target of D524 (w) is at least 60 percent found on documents that no round has read, at least half of the findings useful or arguable, and at most 2 wrong for each document. 1 stored reading of each of the 18 eval documents gives UP 8.8 lists for a document, 7 in the middle, 3 to 37. The 4 solution designs have 3, 11, 16 and 37. These readings are older than the last repair of the extraction, and the documents are invented. The wrong findings below are the findings for each clean list, multiplied by 7 to 8.8 lists, as if no list failed.

| Flow | Found | Right details | Wrong for each document | With 37 lists |
|---|---|---|---|---|
| Present flow | 92% | 73% | 2.7 to 3.4 | 14 |
| Present texts, join C | 52% | 43% | 0.4 to 0.5 | 2 |
| New texts, join B | 80% | 59% | 1.3 to 1.6 | 7 |
| New texts, join I | 72% | 53% | 1.1 to 1.4 | 6 |
| New texts, join B, vote before the join | 76% | 57% | 0.8 to 1.0 | 4 |
| M1, vote before the join | 83% | 65% | 1.0 to 1.3 | 6 |
| M3, vote before the join | 76% | 59% | 0.6 to 0.8 | 3 |

- **The 2 wrong findings can be read for 1 check or for the whole report.** Read for the report, which is what the reader sees, UP shares them with PF, IM, FF, LI and LD.
- **The lists are code and shaped the questions.** On 47 new lists, measured later, M3 finds 79.7% and reports 18.1% of the clean ones ([analysis-unnamed-part-failure.md](analysis-unnamed-part-failure.md), section 7). Nobody knows how often a clean list of a document is reported. An older UP1 found 8, 8 and 9 of 20 planted failures on the eval documents outside the held-out part.

### The next round

State: **done.** Round 2 and round 3 ran after this text, and their results stand in [analysis-unnamed-part-failure.md](analysis-unnamed-part-failure.md).

**Recommendation, no ruling: 1 set of texts and 2 joins of it, M1 and M3, both with a vote before the join, against the present flow.** The 2 differ only in the script, so they share every call.

| What changes | Cause | Direction |
|---|---|---|
| UP1 | it goes silent on a kind and on acts, and leaves out the entry that makes the thing | it loses the kind sentence, the act sentence and the new sentence on the entry that holds the thing. The rules on who Name is and on 2 values stay |
| UP3 | `here` for a small piece that stands alone, and an act put into the value that it sets | alone passes only where the entry is a whole part of Name. The kind and the acts are read with the enclosing name. The sentence on what an entry is for leaves or gets a limit |
| UP2, UP4, UP5, UP20 | nothing or little to win | no change, so their stored answers count again |
| Script | the larger part hides the exact one, and UP1 alone reports a whole list | a part inside a larger one stays where the larger one only adds the entry that is the thing itself. A group that is the whole list needs a second question |
| Reading of a chain of calls | `return plots` stands as an entry | a repair before the round |

| Step | Lists | Calls | Dollars |
|---|---|---|---|
| Smoke: the new UP1 and UP3, 1 run | 12 of the 120 | 24 | 0.01 |
| The new UP1 and UP3, 3 runs, joined with the stored answers of the others. It can stop the round and choose nothing | 120 | 720 | 0.28 |
| 6 questions 9 times, which is 3 voted reviews, and the present flow 3 times | 60 new lists, half failing and half clean, folders, classes, methods and lists of documents | 4,140 | 1.61 |
| Together | | **4,884** | **1.90**, or 1.47 to 2.30 at $0.0003 to $0.00047 a call |

- **The new lists** are written with their verdicts by an agent that sees no form, before any answer, and a person confirms the lines. That session is not in the price. A repair of the reading makes the stored answers of the repaired lists void, which adds a few calls.
- **Stop at $2.50**, and after the second step where M1 finds fewer than 60 percent with right details or M3 reports more than 7 clean lists.
- **The choice between M1 and M3** is written down after the second step, by the score. The new lists then say yes or no to that 1 flow. The other one is counted beside it at $0 and cannot take its place.
- **The rule of a yes needs a ruling before the first answer.** The gain rule of this measure asks for no loss against a present flow that reports nearly everything, so a quiet flow can hardly pass it. The proposed rule is the target itself: at least 60 percent with right details, and at most 10 percent of the clean lists reported, in the mean of the 3 voted reviews.
- **The documents come after a yes.** A voted flow with UP20 costs about $0.06 for a document of 8.8 lists.
- This is round 2 on UP. With no gain the work on the flow stops, by the skill `improve-question`, and the other causes go to a person: the reading, the cases or the model.

**Is a flow good enough for the alpha now? No flow is shown to be.** The present flow misses the target on wrong findings by this estimate. The new texts with join B are the nearest: 80 percent found and 1.3 to 1.6 wrong for each document. 4 things speak against them now: no question of the measure ran on a document, the lists shaped the questions, 11 right lists are lost against the present flow, and a large design with 37 lists would get about 7 wrong findings from UP alone.

**Expected lines for a person.** No line is changed here.

| Case | Doubt |
|---|---|
| `animal-health-jobs-among-the-jobs-of-a-zoo`, `solver-services-among-the-services-of-a-crossword` | the folder says a kind of code and holds only that kind. The book calls such a layout simple, because "the contents of each folder are parts of its name", and D521 (c) and (cc) pass it. D521 (t) fails 2 services beside 1 repository, and here nothing of another kind stands beside them |
| `http-client-arrives-among-the-utilities-of-a-web-module`, `remote-insurance-check-beside-the-rental-creation-service` | 1 entry that is alone and the whole of its part passes by D521 (t) and (cc). It fails only where Name does not cover it |
| `comment-above-a-wrapped-method-head` | marked as doubtful already: the line rests on a comment |
| `join-beside-the-lookups-of-its-class` | every flow names the 2 lookups and the line names the join. It is the same split seen from the other side, and another case accepts both sides |
| `flat-folder-holds-a-row-of-its-documents` | the flows name the 3 documents, and the line also asks for `ParcelRow` |

Without the first 4 lines the present flow has right details on 30.7 of 42 and the new texts with join B on 26.0, so the order of the flows stays.

### How a join is not fitted to the lists

1. Write down the joins before the first answer, and never more than 5: A, B, C, E and I. A sixth idea waits for new lists.
2. Choose by 1 score fixed before: the share found less 2 times the share of clean lists reported. Print beside it the honest count, chosen on 1 half and counted on the other.
3. A gain counts from 6 lists more, net, by the majority of the 3 runs, with no more clean lists reported. 6 clean lists fewer with no failing list lost, net, count too. Between equal forms, the one with fewer questions wins.
4. The confirming half is read once, with the chosen flow and the present flow, 3 runs each. It says only yes or no: the chosen flow finds no fewer and reports no more. It never chooses between forms.
5. A flow that changes after that needs new lists that nobody has read.
6. A question leaves only where the flow without it is no worse. A question that finds little alone can stay: UP5 finds 2.7 lists, and 1.3 of them no other question finds.

### The second yardstick: whole cases against the stored code reviews

The stored reviews of version 0.79.0 are finished for all 73 open cases. They help less than they seem to, because **each stored run asked only the judges that its case tests**. 308 of 1,889 planned judge calls ran. So where the older review says nothing, it mostly was not asked.

| Failure | Abstractions that the new engine asks | Also judged by the older review | Of these reported | Not judged by it |
|---|---|---|---|---|
| UP | 274 | 56 | 9 | 218 |
| PF | 781 | 127 | 13 | 654 |
| FF | 225 | 61, of which 41 only by the first screen | 1 | 164 |
| LI | 18 | 4 | 2 | 14 |

The new engine prepares 72 of the 73 cases. It refuses `core-port-takes-its-own-results-back`, because the reading of the code gives 3 texts that do not stand word for word in the source.

- **How a difference is read:** first check that the older judge was asked there. Then a line of the case decides. With no line, a blind reader decides by the book, without knowing which engine spoke. The maintainer sees only what that reader calls doubtful.
- **What it costs:** the new engine on every abstraction of the 72 cases takes at most 5,537 calls for UP, PF, FF and LI, about $2.60 for 1 run. UP alone, with U20, is 276 lists, 1,656 calls and about $0.50 to $0.80. To ask the older judges of UP on all of it is about $8.45, which is over the limit of the code measures.
- **It stands beside the joined run of 147 cases and does not replace it.** The joined run has a line for each result. The whole cases show how many wrong reports come on ordinary code. Do it once, for UP, after the flow is chosen.
- **What it cannot show:** a judgement of a part that the older review was not asked about, what changed in its judges after 0.79.0, how steady it is, because it has 1 run, and anything on documents. It is no truth either: it finds 35 of the 40 failing lists.

### The other failures

FF, LI, LD and IM were each tuned on documents after this text. What is known of each stands in sections 6, 11, 12 and 13, and the final test in section 18.

## 18. The final test of release 1

The skill `abstraction-review`, before the move, ran 1 time on 12 documents that no question had read, with the reading of the text included. The rule was written before the run. The commit was frozen, and a script graded the results by failure and lines. The number is stated with the release and does not hold it back (D524 nn).

### The result, before the repairs

| Failure | Due lines | Found as a finding | Only asked | Missed | Clean lines reported | Findings that no line names |
|---|---|---|---|---|---|---|
| PF | 32 | 9 | 1 | 22 | 8 | 10 |
| UP | 12 | 7 | 0 | 5 | 3 | 31 |
| IM | 8 | 4 | 0 | 4 | 0 | 7 |
| FF | 6 | 5 | 1 | 0 | 0 | 5 |
| LD | 6 | 6 | 0 | 0 | 3 | 3 |
| LI | 6 | 1 | 4 | 1 | 1 | 8 |
| **All** | **70** | **32 (46%)** | **6** | **32** | **15 of 74** | **64** |

- **The rule asked for 60% of the due lines, so it is not met.** Of the 58 due lines that are clear, 31 are found, which is 53%. On 8 of the documents, which hold only lines of PF and UP, it is 16 of 44. On the other 4 it is 16 of 26.
- **The findings that no line names:** an independent reader who did not know the questions calls 1 of the 64 right, 8 arguable and 55 wrong.
- **PF misses the most.** 22 of the 32 lines missed are lines of PF.
- **Cost:** $2.86 and 22 minutes for all 12 documents, so about $0.24 for 1 document. The documents ran beside each other.
- **1 real design document** was run too.

### What is open in it

**The verdicts on UP wait for a person.** 31 of the 64 findings are of UP, and the reader calls 26 of them wrong and 5 arguable. The reader often says that each entry is a direct part of the thing that the list is about. The questions saw only the heading as the name (section 4). Until a person has said how a list under a heading is read, nobody knows how many of the 26 are wrong.

### The repairs after it

No question changed. 4 changes of the scripts followed:

| Change | Reason |
|---|---|
| IM never compares 2 cells of 1 table row as 2 answers of a rule | a table with a column for today and 1 for the plan gave 5 wrong findings |
| LI asks the writer where the text shows no request | 8 wrong findings rested on no shown request |
| LD asks the writer about each act that is offered under a condition | the text often leaves out who works out the condition |
| UP needs a second question where UP5 names 1 entry in a document | the total row of a table read as a list of steps |

Counted again on the stored answers of the same 12 documents:

| | Before | After |
|---|---|---|
| Due lines found by the 5 failures without UP | 25 of 58 | 25 of 58 |
| Wrong findings of these 5, clean lines included | 42 | 27 |
| Due lines found by UP | 7 of 12 | 7 of 12 |
| Findings of UP that no line names | 31 | 22 |

**This proves nothing.** The repairs were chosen on these 12 documents, and no model was asked again. The documents are read now, so the next proof needs new ones.

### A stage of more than 500 calls

1 workflow can start 1,000 agents, and it can ask each call 2 times. So 1 workflow asks at most 500 calls. A larger stage is asked in parts, 1 workflow after the other, and the plan no longer stops there (D524 ss). A design of 500 lines passes this limit. The plan shows all calls and dollars and the number of workflows, and 1 yes of the user covers them all. Such a stage was not part of the test.

## 19. What release 2 starts from

1. **The name of a list.** UP takes the heading as the name, and a reader may take the thing that the list is about. A person decides how such a list is read. Then the message can show that thing.
2. **The cut at 28 words.** PF5 sees at most 28 words of the text of each inner part. A misplaced sentence after them is hidden, so PF6 is never asked about it.
3. **Questions to the writer that the document already answers.** The test gave 71 questions on 12 documents, and the repairs add more. Each question sees 1 abstraction, so it does not see an answer that stands under another heading.
4. **The reading of the text was never measured alone here.** A miss can come from the reading or from a question, and the test does not tell them apart. The older measure of the reading is on documents that shaped it.
5. **Code blocks that are not read.** A block with no name of its form, or of a form with no reader, stands under `NOT READ` in `found.md`. No check sees it.

For UP, [analysis-unnamed-part-failure.md](analysis-unnamed-part-failure.md) says what was tried and what not to try again. For names, [analysis-misleading-names.md](analysis-misleading-names.md) does.

## 20. The way of the judges

State: **built, and no model has run on it.** The judges are the ones of the code review before the move, with the same agents, models and messages. `RS/review/judges/agents-of-the-review.json` holds the 25 agents: 20 judges, 2 screens, the answer finder, the refuter and the verifier. A judge can answer up to 5 failures. The scripts of these failures share its step, so 1 call is asked and paid once.

The stages run in this order, and a stage with no call is left out:

| Stage | What is asked | Where |
|---|---|---|
| `prepare`, `prepare-2` | the I/O screen: which calls to the outside run I/O. A second call covers the groups that the first one left open. With rules in the cache of the user nobody is asked | `RS/review/judges/IoRuleScreen.mjs` |
| 1 | the presence screen, and every judge that does not wait for it | `RS/review/judges/PresenceScreen.mjs`, `RS/review/findings/checks/JudgeCheck.mjs` |
| 2 | the judges behind the screen, with only the open checks | `RS/review/judges/ScreenGates.mjs` |
| `answerQuestions` | the answer finder, on each question of a judge | `RS/results/second-look/SecondLook.mjs` |
| `refute` | the refuter, on each finding, each proved question and each covered path | the same |
| `verify` | the verifier, on each list with a refuted result | the same |
| `answerQuestions-2` | the answer finder, on each finding that the verifier lowered for a missing line | the same |

**Who is asked about what.** `plan` chooses the judges with `RS/review/judges/ChoiceOfTheJudgeCalls.mjs`, by the scale and the change of each abstraction, and by the enrichments for a relation, an end method, an entry boundary and a boundary path. A test plan is asked for each application. In a document only the name, the inner abstractions and the prevention checks are asked.

**The screen gates 3 judges.** They are `correctness-prevention`, `performance-abstraction` and `design-leaked-details`. A check reads 1 or more of the 9 answers of the screen. A check with no such answer, such as Remove Hidden Dependencies, stays open whatever the screen says, and its judge still waits for the screen. Test code does not wait for the screen, and neither does a core operation that takes its own output back or a rebuilt value.

**10 checks need no model.** A script finds them in the code, such as a test name with no *should*. They get no second look.

## 21. The flow of a judge check

An invented example is `FF/correctnessPrevention` on the method `placeOrder` of an order service that catches a failed payment.

```mermaid
flowchart TB
  T["<b>1 abstraction and<br/>1 judge with its checks</b><br/>chosen by plan"]:::i
  K{"<b>Script</b><br/>does a check wait<br/>for the screen?"}:::s
  SC["<b>Presence screen</b><br/>9 yes or no answers on up<br/>to 12 abstractions a call"]:::j
  J["<b>Judge</b><br/>only the open checks,<br/>reads 1 file"]:::j
  L{"<b>Script</b><br/>does a quoted line<br/>stand in the code?"}:::s
  X["Dropped, and named<br/>in the evidence"]:::p
  P["Pass"]:::p
  AF["<b>Answer finder</b><br/>does a line of the<br/>input answer it?"]:::j
  RF["<b>Refuter</b><br/>is there a line that<br/>shows it is wrong?"]:::j
  VF["<b>Verifier</b><br/>rules on the refuted<br/>findings of 1 place"]:::j
  A2["<b>Answer finder again</b><br/>looks for the line that<br/>the verifier missed"]:::j
  F["<b>Finding</b><br/>in review.md"]:::f
  Q["To consider"]:::p
  R["Rejected, and named<br/>in the evidence"]:::p
  T --> K
  K -->|"no"| J
  K -->|"yes"| SC
  SC -->|"every check closed"| P
  SC -->|"open checks, or all<br/>if it gave no answer"| J
  J -->|"nothing found"| P
  J -->|"possible<br/>findings"| L
  L -->|"none does"| X
  L -->|"yes: a question"| AF
  L -->|"yes: a finding"| RF
  L -->|"yes: I/O in a loop<br/>or a test plan"| F
  AF -->|"a case is open, or a copy<br/>in another application"| Q
  AF -->|"ruled out"| R
  AF -->|"proved"| RF
  RF -->|"not refuted"| F
  RF -->|"refuted"| VF
  VF -->|"keep, lower, or combine<br/>several into 1"| F
  VF -->|"reject"| R
  VF -->|"lower, and it names<br/>the line it missed"| A2
  A2 -->|"proved: as before,<br/>open: stays lowered"| F
  A2 -->|"ruled out"| R
  classDef i fill:#ffffff,stroke:#5f6368,color:#111111
  classDef s fill:#eceff1,stroke:#5f6368,color:#111111
  classDef j fill:#ffe8cc,stroke:#e37400,color:#111111
  classDef f fill:#fde2df,stroke:#c5221f,color:#111111
  classDef p fill:#dff3e4,stroke:#188038,color:#111111
```

| Step | What decides | Where |
|---|---|---|
| Which checks stay open | each check whose answers of the screen are all yes. With no answer of the screen every check is asked | `listOpenCheckIds` in `ScreenGates.mjs` |
| Whether a finding stands | 1 or more of its quoted lines stands in what the judge was shown. A line read from the numbering of the judge file is repaired first | `RS/review/findings/lines/LineCheck.mjs` |
| Finding or question | the judge wrote `consider`, or a script turned it into 1, such as where the 2 places lie in different applications | `RS/review/findings/marks/Considerations.mjs` |
| No second look | the I/O judge, a finding of the test plan, and the checks of a script | `takesNoSecondLook`, and `RS/review/findings/second-look/RefuterSelection.mjs` |
| The answer finder | *proved* makes the question a finding, *ruled out* closes it, *open* leaves it to the author. An answer is *proved* only where no case is open. A copy in another application is never *proved*. An answer whose quoted line does not stand counts as none | `RS/review/findings/second-look/FinderAnswers.mjs`, `RS/results/second-look/SecondLook.mjs` |
| The verifier | *keep*, *lower*, *combine* or *reject*. A reject with no fact keeps the finding, and a combine needs a summary and 2 or more findings | `RS/results/Verdict.mjs`, `RS/results/second-look/Combining.mjs` |
| The answer finder again | only for a lowered finding with a line that would confirm it. *Proved* takes the lowering back, *ruled out* rejects it, *open* leaves it lowered | `RS/results/second-look/SecondLook.mjs` |

- **The diagram leaves 4 cases out.** A judge with no answer leaves its checks not judged. A finding on code that the change did not touch becomes a question at the end. A finding whose refuter or verifier gave no answer stands, and the report says so. A question of the I/O judge or of the test plan goes to no answer finder and stays a question.
- **A covered path** is a path that a test already runs. The refuter reads it too, and a rejected one is reported as a path with no test.
- **The report** is `review.md` for a reader, `review-evidence.md` with everything that was dropped, rejected or not asked, and `review.sarif` for a tool. The findings are grouped by the fix that they need.

## 22. All checks with their folder

The folder holds 25 scripts, 1 for each failure, with 58 checks. A check stands in exactly 1 of the 2 lists of section 1. The id of a check is the marker of its file, a slash and its name, such as `FF/failureToldAsSuccess`. A star marks a check whose judge waits for the presence screen. The script of a check with a judge is the name of the judge without hyphens.

Only the script of a failure stands at the root of its folder. 2 failures have more files, and these stand in subfolders:

```text
AN/simplicity/incomplete-mental-model/
  IM.mjs
  decision-in-several-places/   DecisionWithoutOneOwner.mjs
  change-in-several-places/     DataWithoutOneOwner.mjs  KeptData.mjs
AN/simplicity/unnamed-part-failure/
  UP.mjs
  groups-of-the-answers/        GroupsOfTheAnswers.mjs  JoinedQuestions.mjs  JoinedParts.mjs
  list-under-review/            ListUnderReview.mjs  WordsOfAName.mjs
```

| Failure | Script in `AN/` | Small questions | Judges | Script alone |
|---|---|---|---|---|
| Compression Failure | `simplicity/compression-failure/CF.mjs` | none | `correctnessSimplicityTestMethod` | none |
| Incomplete Mental Model | `simplicity/incomplete-mental-model/IM.mjs` | `decisionInSeveralPlaces`, `changeInSeveralPlaces` | `simplicityDecision`, `designEntryBoundary` | none |
| Open Construct Overload | `simplicity/open-construct-overload/OC.mjs` | none | `simplicityMethod` | none |
| Prediction Failure | `simplicity/prediction-failure/PF.mjs` | `misleadingName`, `misplacedInnerPart` | `simplicityVariable`, `simplicityMethod`, `simplicityClass`, `simplicityModule`, `correctnessSimplicityTestMethod`, `simplicityComment` | `exposedDomainTypes`, `appImportsInOut`, `spiImplementedInsideApp`, `testFileName`, `testNameWithNoShould`, `singleLetterName`, `methodNameWithARelatingWord`, `noteOfWorkWithNoTicket` |
| Unnamed Part Failure | `simplicity/unnamed-part-failure/UP.mjs` | `detailsAmongParts` | `simplicityMethod`, `simplicityClass`, `simplicityClassInnerAbstractions`, `simplicityModule`, `simplicityModuleInnerAbstractions`, `correctnessSimplicityTestMethod`, `simplicityComment` | `phaseCommentInProductionCode` |
| Leaked Details | `design/leaked-details/LD.mjs` | `ruleInTheWrongPart` | `designLeakedDetails`*, `designEntryBoundary` | none |
| Missing Boundary | `design/missing-boundary/MB.mjs` | none | `designMissingBoundary` | none |
| Over-Extraction | `design/over-extraction/OE.mjs` | none | `designOverExtraction` | none |
| Scoped Parameters | `design/scoped-parameters/SP.mjs` | none | `designScopedParameters` | none |
| Type per Variant | `design/type-per-variant/TV.mjs` | none | `designTypePerVariant` | none |
| Exclude Illegal States | `correctness/exclude-illegal-states/IS.mjs` | none | `correctnessPrevention`*, `designEntryBoundary` | none |
| Fail Fast | `correctness/fail-fast/FF.mjs` | `failureToldAsSuccess` | `correctnessPrevention`* | none |
| Integration Test Needed | `correctness/integration-test-needed/IT.mjs` | none | `correctnessTestPlan` | `applicationRoot` |
| Partial Path Test | `correctness/partial-path-test/PT.mjs` | none | `correctnessTestPlan` | none |
| Protect the State | `correctness/protect-the-state/PS.mjs` | none | `correctnessPrevention`* | none |
| Remove Edge Cases | `correctness/remove-edge-cases/EC.mjs` | none | `correctnessPrevention`* | none |
| Remove Hidden Dependencies | `correctness/remove-hidden-dependencies/HD.mjs` | none | `correctnessPrevention`* | none |
| Test Behavior | `correctness/test-behavior/TB.mjs` | none | `correctnessSimplicityTestMethod` | none |
| Unit Test Needed | `correctness/unit-test-needed/UT.mjs` | none | `correctnessTestPlan` | none |
| Unit Test to Remove | `correctness/unit-test-to-remove/RT.mjs` | none | `correctnessTestPlan` | none |
| Validate at the Boundary | `correctness/validate-at-the-boundary/VB.mjs` | none | `correctnessValidateAtTheBoundary` | none |
| Excess Retrieval | `performance/excess-retrieval/ER.mjs` | none | `performanceAbstraction`* | none |
| Looped I/O | `performance/looped-io/LI.mjs` | `oneRequestForEachItem` | `performanceIoPaths` | none |
| Repeated Retrieval | `performance/repeated-retrieval/RR.mjs` | none | `performanceAbstraction`*, `performanceIoPaths` | none |
| Resource Recreation | `performance/resource-recreation/RC.mjs` | none | `performanceAbstraction`* | none |

Working Memory Overload has a marker, `WM`, and no script. A judge of the design names it as the cognitive failure behind a finding, such as in *Working Memory Overload (Over-Extraction)*.
