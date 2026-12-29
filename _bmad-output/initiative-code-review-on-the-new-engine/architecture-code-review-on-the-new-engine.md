---
title: "Architecture: the data structures of the new engine"
type: architecture
status: draft
created: 2026-12-27
updated: 2026-12-29
author: bmad-agent-architect
sources: [docs/records/decisions.md]
---

# Architecture: the data structures of the new engine

This document describes the records of the new engine, which stands in the skill `review`, and the pass that moved the code review onto them. The flows of the engine as it stands, with a diagram of each, are in [architecture-flows-of-the-engine.md](../initiative-review-any-abstraction/architecture-flows-of-the-engine.md), and the order in which its modules may import each other is in `.claude/skills/run-checklist/tests/review-scripts/ModuleOrder.mjs`. Sections 1 to 6 are the records, and only they define a field. Section 7 gives the reasons, so that nobody undoes a choice by accident.

**What the engine does.** Scripts read a source and write what they found. 1 script for each failure picks what to ask about, asks agents, and decides from their answers. The records below pass between these parts. `RS/` is `plugins/laminar/skills/review/scripts/`.

**1 name on 2 sides, and both stay.** `RS/code/` has the classes `Abstraction`, `Relation` and `AbstractionChange` of the code graph. They are working objects: a walk builds them step by step, adds roles and frameworks later, and asks them for a boundary or an ancestor. `RS/abstractions/` has no such class. Its files hold the words, the keys and the functions of the records, and a record is plain data. So no class has to be joined. The words are what can be mixed up: `Scale`, `CHANGE_KINDS` and `RELATION_KINDS` stand on both sides with other values, `CLASS` in the graph and `class` in a record. A file that needs both imports the words of the graph as `ScaleOfTheGraph`, `CHANGE_KINDS_OF_THE_GRAPH` and `RELATION_KINDS_OF_THE_GRAPH`. In the code review this is the writer of `abstractions.json`. The merge also builds a code graph, in `AbstractionsAtPlaces.mjs`, and needs no word of a record for it.

**What is proved:** scripts turned stored runs into this form and back, and the engine then built its calls again. The new call, the result of a check, the covered path and the second look were not tried. The skill `design` ran 1 pass and did not finish its last step, by the note of story 1.1. A trial shows that the form holds enough, and each story still proves the real scripts.

Words of the numbers: *measured* means that a script counted it on stored runs, and *read* means that a person or an agent read it in the code.

## Table of Contents

- [1. The folder](#1-the-folder)
- [2. The records of a source](#2-the-records-of-a-source)
- [3. What a script prepares for a question](#3-what-a-script-prepares-for-a-question)
- [4. Calls, answers and results](#4-calls-answers-and-results)
- [5. The public methods](#5-the-public-methods)
- [6. Examples](#6-examples)
- [7. The reasons](#7-the-reasons)
- [8. The requirements of the epic](#8-the-requirements-of-the-epic)
- [9. The pass](#9-the-pass)
- [9b. The data that the packages build](#9b-the-data-that-the-packages-build)
- [10. Known differences and open points](#10-known-differences-and-open-points)

## 1. The folder

```text
RS/abstractions/
  Abstraction.mjs   AbstractionChange.mjs   SourcePlace.mjs   StatedTextMatch.mjs
  AbstractionsFileForm.mjs   AbstractionsFileStop.mjs   PartialMarks.mjs   AbstractionIds.mjs
  file/AbstractionsFile.mjs
RS/enrichments/
  Enrichment.mjs   EnrichmentItems.mjs   EnrichmentDeclaration.mjs   EnrichmentStop.mjs   file/EnrichmentsFile.mjs
RS/results/                   what the merge and the report of the code review need too
  Finding.mjs   CoveredPath.mjs   Citation.mjs   ReportedPlace.mjs
  RefutationAttempt.mjs   Verdict.mjs
RS/ask/            QuestionCall.mjs   AnswerFolder.mjs   Sendings.mjs
RS/checks/check-result/   CheckResult.mjs   CheckState.mjs   NotCheckedReason.mjs
```

`RS/checks/check-result/` stands below `RS/ask/` and `RS/results/`, because both import it and it imports neither.

**Classes with behavior:** `AbstractionsFile`, `PartialMarks`, `EnrichmentsFile`, `EnrichmentItems`, `EnrichmentDeclaration`, `QuestionCall`, `CheckResult`, `NotCheckedReason`, `Finding`, `CoveredPath`, `Citation`, `RefutationAttempt`, `Verdict`. **Files of functions:** `AbstractionsFileForm`, `AbstractionIds`, `StatedTextMatch`, `AnswerFolder`, `Sendings`, `ReportedPlace`. **Plain records,** which are data with no method: every other name. `Abstraction.mjs`, which also holds the relation, the decision and the stated text, `AbstractionChange.mjs` and `SourcePlace.mjs` hold the words and the keys of their record and the functions that read it, and no class. A small shape inside a record, such as a line of a finding, is described in the file of its record and gets no file and no class of its own.

A run folder holds `abstractions.json` (`version`, `sourceRoot`, `sources`, and the lists of abstractions, changes, relations and decisions), `enrichments.json`, 1 file for each answer, the folder `given-files` with each file that a message names, and `results.json`.

## 2. The records of a source

### Abstraction

1 thing with 1 name, such as a class, a table in a design, a heading or a skill. **Hides:** from which form of source it came, and how its name is shown.

| Field | Type | Reader |
|---|---|---|
| `id` | text, only an identity. Abstractions and decisions share 1 space of ids, where a decision with a title is named by the id of that title. The form check stops on an id that stands 2 times and on a link to an id that is not there. An id is compared as a whole or by its start, and nobody reads a meaning out of its first word | every record that points to it |
| `scale?` | `variable`, `method`, `class`, `module`, `system` | choice of judges, first line of a judge file, 3 readers of the engine |
| `name` | text | every message |
| `shownName?` | text, only where the shown name is not the one that the rule builds | first line of a judge file, reports |
| `namePlace` | SourcePlace of the name; for a folder only the path | is it named in code, small questions, order of a source |
| `places` | SourcePlace[]: where the source states it; for code the whole declaration | reports, changed lines, texts on a name |
| `enclosingAbstractionId?` | id | walks, and the pick of siblings |
| `sourceWord?`, `visiblePart?`, `internals?` | StatedText | small questions |
| `furtherStatements?`, `declaredTypes?`, `limits?` | StatedText[] | small questions |
| `naming?` | what is known of the name | see below |
| `mention?` | `in passing`, `not as a part` | choice of checks, list of parts |
| `body?` | what is known of what stands inside, where `internals` is its text. A body can be known to be missing, or be counted, with no text at hand | see below |
| `applicationRole?` | its role in an application | see below |
| `isAFileOfFunctions?` | true | first line of a judge file, choice of judges |
| `lacksATestRunner?` | true, on an application | test plan |
| `reviewScope?` | a choice of the run and not a property of the thing. `context only`: shown and never judged; `whole`: judged also where the change does not touch it, by the option for whole files | choice of checks and judges |

| Part | Field | Reader |
|---|---|---|
| `naming` | `namesTheSubject?`: the name says what the text is about and promises nothing | question on names, texts inside, report |
| | `isGivenByAStandard?` | choice of checks |
| | `leftOutOuterTypeName?`: the outer type that a use of the name leaves out | question on names |
| `body` | `availability?`: `must be opened` or `not given` | choice of a question, choice of the performance judge |
| | `hasTheListOfATemplate?`: a template lists what stands inside, and not the writer | choice of checks |
| | `stepCount?`, `phaseMarkCount?` | test plan, compression |
| `applicationRole` | `testRole?`: `test`, `helper`, `hook`, `other test code`, `not known` | choice of judges, reports |
| | `boundaryRank?`: `system boundary`, `module boundary`, `domain model`, `api implementation`, `in code`, `out code`. Left out where no script knows it | a line of each judge file |

- **A test kind that is not known is written as `not known`.** A method of test code whose source gives no kind, such as each one of a shape model, is not known to be a test, a helper or a hook. `other test code` stands for test code that has no kind, such as a class, a folder or a value.
- **`body.stepCount` stands only on a method whose body was counted.** It counts the statements that start on a line below the line that opens the body, so a statement on that line is not in it, and a method of 1 line with none counted has no count. A type has no count of steps: the number of its members stands as `memberCount` in `judgeInputs` until the enrichments take it, because the test plan reads it. A variable has neither.
- **`body.availability: not given` says that the source holds no body of the thing:** a method that a shape model plans with no body, and a type that it plans with no method body, also a data record of fields only. No later part of the writer writes over the mark.
- **1 link, stored once.** The inner abstractions follow from `enclosingAbstractionId`, in the order of the list of the file. That list is never sorted: a writer sets its order, a reader keeps it, and in code it can go back to an earlier line. The same holds for the decisions. **Only `AbstractionsFile` puts the 2 lists together:** each list keeps its own order, and a decision comes before the next abstraction where that one stands later, by the order of `sources` and then by the line. On 1 line the abstraction comes first. A decision in code comes after all abstractions, because the folders of a code run stand first in the list and last in `sources`. An abstraction with no line, such as a folder, or with a source that `sources` does not list, comes before the decisions that are left.
- **The enclosing abstraction of code is found by name and by lines,** by the first of these rules that fits. The lines are those of the records and of the types in the code graph:
  1. What stands in a method has that method.
  2. The innermost class of the same file that has the full or the simple name and whose lines hold the record. A class that is a record gives a link to it. A type that only the code graph knows gives a context type with its true lines. A **context abstraction** is one that the file holds only as context, with the scope `context only`: a folder between 2 others, a file, a step, a called operation or a type. A **context type** is the context abstraction of a type, which the rule makes.
  3. In a language that declares a method outside its type, such as Go, Rust, C++ and Swift: the 1 class of the file with that name.
  4. A nested type whose outer type the file does not declare gets a context type with that name and no line, such as `QuoteNotice` for `QuoteNotice.MemberRefundApplied`.
  5. Else the innermost class whose lines hold the record, and where none does, the folder. This also holds for a name that is a file, a method or a variable: today's text shows the constant of a file as `preorder-controller#PICKUP_SLOT_FORMAT`, and its record stands in the folder.
- **A context type is never made for a class that is a record,** nor for the name of a file, a method or a variable. It has no enclosing id, because the change does not say it. Its id is `context:<source>:<full name>`.
- **`shownName` is also stored where the link does not give the name that today's text shows as the enclosing one,** so that nobody has to guess it back from the link.
- **A class that gives its file the name carries the lines of the whole file** today and stands for both. A type beside it, such as `Cart` in `Order.java`, is then in the file and not in the type. The truth check of 10 lists each such type.
- **The test on lines holds for a declaration.** A type that the change only mentions has the lines where it is mentioned, so the truth check does not compare them and lists it as a known exception.
- **A field of a group is a record of its own.** The code review judges the fields of a class that stand together as 1 item. A group is only a list of their ids.
- **No `scale` means 1 thing:** the ladder of scales has no rung for it, such as a heading, a step or the name of a skill. A script that knows the rung writes it, also for a type in a block of code or of GraphQL inside a text: the type is a `class`, a method or a field with arguments is a `method`, every other field is a `variable`. A table of SQL has no rung.
- **A field with no value is left out,** also `heading` where no heading stands above. The form check still takes an empty `heading`, and both mean the same: `SourcePlace.readHeading` gives an empty text for a missing one, and every reader of a heading asks it.
- **A field whose name ends in `AbstractionId` names an abstraction and never a plain decision.** 2 files for people are the exception, because they keep their form: `findings.json` and the file of decided findings. `fromId`, `toId`, `recordId` and the ids of a target may name either.
- **What does not hold is left out.** Only a file that a person gives may say `false`, which means that no script sets this mark; the reader of that file takes it in and stores no `false`.
- **`visiblePart` of code** is the head of a type, the signature of a method and the declaration of a field or a value. A folder and a file have none, because their inner abstractions are the visible part.
- **Declared types and limits are read together in the order of their lines,** and on 1 line the type comes first. So a limit that stands before its type on the same line, or a statement that a reader finds out of the order of the lines, comes in another order than before this form.
- **`internals` is 1 text with its whole range.** The part of a section that speaks of its heading itself is an enrichment, because only questions need that cut.

### StatedText and SourcePlace

`StatedText` is `{ text, place, cell?, saysNothingOfTheName?, isABodyOfCode? }`, and `cell` is `{ columnName?, textWithTheHeaders? }`, because a row can have its headers and no column. `isABodyOfCode` marks the code of a method that a document shows in a block, so a question on what happens inside reads that code and not a sentence about it. Inside an enrichment the same facts stay the items `column` and `textWithTheHeaders`, because an item has no `cell`. `SourcePlace` is `{ source, heading?, fromLine?, toLine? }`, and only `source` is required, in every file and in every enrichment. The place of a name in a document also needs `fromLine`, because a report and a section point at that line. No `toLine` means the 1 line `fromLine`, and no `fromLine` means the whole source, such as a folder or a changed file. `toLine` never stands without `fromLine`. A StatedText of an abstractions file still needs its lines, because the check of the texts reads them. **`SourcePlace` hides** the rule of what is code: every source is, but for the ending of a document (`md`, `markdown`, `mdx`, `txt`, `adoc`, `rst`). So a folder and a file of settings count as code.

### AbstractionChange

What a change did to 1 abstraction. **Hides:** whether git or a sentence tells it. It stands in a list of its own, so an abstraction reads the same with and without a change.

| Field | Meaning | Reader |
|---|---|---|
| `abstractionId` | | |
| `kind?` | `created`, `modified`, `boundary modified`, `internals modified`, `moved`, `renamed`, `unchanged`, `removed`. `modified` stands where the source does not tell which side changed. Left out only beside `isReferencedByTheChange` | choice of judges, line `Change:`, checks |
| `isReferencedByTheChange?` | true: changed code uses it, and it did not change itself | choice of judges |
| `kindByItsLines?` | what the changed lines show: `created` where all lines of the thing are new, `moved` where they stood elsewhere, `modified`, `unchanged`. They are compared with the base of the branch where the run names one, else with the start of the change, and `kindBase` of the run says which. Left out for a removed thing and for a source with no lines, such as a shape | report |
| `limitedTo?` | a list of `comments`, `created subfolders`, `what the folder exposes` | choice of judges |
| `statements?`, `isStatedOnlyInPart?` | from a text: the sentences, 1 or more; and that they tell only a part of what changed, which stands only with `modified`. In a file that a person gives, the check of the file stops on it beside another kind | small questions |

- **A source with no change has no record of this kind:** a document, and a run of named files. A file that is judged whole although no line in it changed is `unchanged`.
- **The changed lines stand in 1 enrichment of the run,** `changedLinesOfTheFiles`, and not in this record. A judge file names several ranges, other files, removed lines and new files, and a script cuts them to the lines that it shows.
- **The first statement proves the kind.** Where it does not stand in the source, the whole change is left out and the report names each of its statements, because a further statement does not say which kind of change it belongs to.

### Relation

`{ kind, fromId, toId, statement, surroundingBlocks? }`. `statement` is a StatedText. An entry of `surroundingBlocks` is `{ word, text? }`, such as `{ "word": "loop", "text": "for each order line" }`. The kinds are `calls`, `returns`, `reads`, `writes`, `depends`, `owns`. **Hides:** in which form the source shows the link. A reader names each kind that it means, so a sent answer never counts as work of its sender. Readers: questions on writers, users and calls, the pick of methods along `calls`, and the script that reads `owns` to find who decides.

### Decision

A rule of the business or of the design. **Hides:** the form in which the source states it, and which id names it. It may stand in no abstraction.

| Field | Meaning | Reader |
|---|---|---|
| `id?` | only on a decision with no title | targets, results, citations, relations |
| `titleAbstractionId?` | only on a decision with no `id`: the abstraction that this decision belongs to as its own rule, so that its name is the title of the decision, such as a heading over its `Rule:` line. The id of the title then names the decision in a target, a call, a result and a citation | the same |
| `label?` | the row and the header of a cell | the message |
| `reviewScope?` | `context only`, only on a decision with no title, because a title has a `reviewScope` of its own | choice of checks |
| `enclosingAbstractionId?` | only on a decision with an `id`: the abstraction in which it stands. A decision with a title stands in its title | path of the decision, statements of the abstraction around it |
| `statements` | 1 or more StatedText: each place under this 1 abstraction that states the rule | 3 checks on decisions, citations, graders |

- **A plain decision** has an `id` and stands in the text with no name of its own. Its shown name is its first sentence. A project's narrowing and a decided finding of the scope `name` compare that sentence.
- **A title and its decision count as 1 thing:** the checks take the abstraction and its own decision as 1 thing with 1 id. So each check has 1 result on it, and 2 findings on it that rest on the same lines are 1 entry of the report, by the rule of today. An abstraction is the title of 1 decision at most, and the form check stops on a second one.
- **A rule that needs more than its sentence,** such as a change, a limit, a visible part or a thing inside it, is written as an abstraction whose name is the sentence, with a decision that has it as its title. Where the name and the sentence are equal but for white space, the abstraction is no part of the thing around it, and the path leaves it out.
- **The first statement speaks for the decision.** Every message, order and citation reads it. The further statements are read only where the places count: the graders and the coverage.
- **Every check gives a plain decision a result,** as it does for an abstraction. Most are `not asked` with the cause `less than the check needs`. The counts of abstractions that a command prints hold the plain decisions too.
- **The same sentence under 2 abstractions is 2 decisions.** Whether 2 texts state 1 rule is what a question answers (`IM1`), so no record may settle it before. 1 record has several statements only where 1 abstraction holds them all.

**Nobody who is responsible is stored.** A script works it out from the first statement, in this order: the 1 stated owner, which a relation `owns` to the decision gives; else, where the first statement is a line of code, the abstraction around it, which is the title where there is one; else nobody, and a question asks. So a line of code with nothing around it and no owner asks too. With 2 stated owners a text asks, and code goes on to the abstraction around the line. Each name that comes out counts among the possible deciders of the other decisions. This holds for a file that a person writes too.

**4 stops of the form check** name the way out, because a person could write these before:

| What stands in the file | What the stop says |
|---|---|
| `decision`, `decisionLabel` or `decider` on an abstraction | write a record in `decisions`; for the one that decides, write a relation `owns` from it to the decision |
| a change whose `abstractionId` names a plain decision | write the rule as an abstraction with the sentence as its name, and a decision that has it as its title |
| an abstraction whose `enclosingAbstractionId` names a plain decision | the same |
| a second decision with 1 title | leave the first one with the title, and give the second an `id` and the title as its `enclosingAbstractionId` |

## 3. What a script prepares for a question

### CheckTarget

`{ ids }`: what is judged as 1 thing. 1 class is 1 target with 1 id. 5 methods that are judged together are 1 target with 5 ids. An id is of an abstraction or of a decision, and never of a finding. A target may hold records that are context only beside the ones that are judged, such as the unchanged end method of a loop. It is left out as context only where every id is context only. Another reason, such as a narrowing or a removal, leaves it out only where it holds for each id that is not context only. **Hides:** that the order of the ids does not count.

### Enrichment

**Hides:** the search that made it, by a script or by a model.

```text
Enrichment      { name, target?, items }
EnrichmentItem  { role, kind?, id?, recordId?, name?, place?, text?, value?, items }
```

- An enrichment with no target is about the whole run. The sentences that check a rule are such an enrichment, `textsThatCheckARule`. The names that may be 1 thing are another one, `possiblyTheSame`, with 1 item `pair` for each 2 names and 2 items `member` in it. No pair means that somebody looked and found none.
- `id` is an id of its own, such as `E2.1` of a call. `recordId` is the id of an abstraction or a decision that the item stands for.
- `role` says what the item is for the one around it, such as `line` or `calledAt`. `kind` is a kind of its own, such as `for` of a loop. `value` is a text or a number.
- What a search left out is an item too, with the role `leftOut`: `name` says what, `value` how many where somebody counted, and `text` the words of a message. Where only the files of a patch were read, the item `searchedOnlyThePatch` says so. A reader asks by role, so it never takes such an item for a find.
- `items` of an enrichment and of each item is an `EnrichmentItems`, the 1 owner of the walk and of the check of the words.

**Found, not found, not looked:** an enrichment that is not there was not looked for. An enrichment with no items was looked for in full, and nothing was found. What was found and thrown away is not "nothing found", so then the enrichment is not written. Inside an item, a role that is not there was not found; an empty list means the same and is not written. Where a reader must tell "not looked" for 1 item, that part is an enrichment of its own about that thing.

### EnrichmentDeclaration

The words of 1 enrichment. A declaration that both skills read stands in `RS/enrichments/declarations/`, because only the abstraction review imports from the other. A reader passes the declaration and never a name as text. **Hides:** the check of an item against its words.

```js
export const LOOPS_THAT_REACH_THE_END_METHOD = new EnrichmentDeclaration("loopsThatReachTheEndMethod", {
  endMethod: { has: ["id", "name", "place"] },
  endCall: { has: ["id", "place", "text"], items: {
    call: { has: ["name"] },
    calledOn: { mayBeMissing: true, has: ["name"] },
    calledMethod: { mayBeMissing: true, has: ["name"] },
  } },
  reachingCall: { has: ["name", "place", "text"], items: {
    call: { has: ["name"] },
    loop: { has: ["kind", "place", "text"], items: {
      direction: { has: ["value"] },
      changedMethod: { has: ["name"] },
      changedCall: { mayBeMissing: true, has: ["place"], items: { call: { has: ["name"] } } },
      hop: { has: ["name", "place", "text"], items: { call: { has: ["name"] } } },
    } },
  } },
});
```

- `has` names the fields that each such item carries, and `mayHave` the fields that it may carry.
- An enrichment is made only by its declaration, so an unknown role, a missing role, a missing field and a field that is not declared stop where it is made. An enrichment with no items passes.
- `findByRole` and `listByRole` stop on a role that is not declared at that place, so a wrong word of a reader shows too.
- It gives no type of a value and no condition between 2 words. Only words with a reader are declared.
- The order of the items is kept inside 1 role, and not between 2 roles.
- A line with no place is a text that the script made. Its declaration names `place` in `mayHave`, and nothing can cite such a line.
- The writer of a message decides whether a line shows its path, by the source of the line and the name of its section. No item holds that.
- **A count is declared too:** how often a role may stand, such as 2 members of a pair, and how many ids the target holds.
- **A changed enrichment changes the plan.** The hash that the approval of a plan rests on covers the abstractions and the enrichments. A run folder with no `enrichments.json` stops, because every run writes one.
- **1 limit:** where a role may be missing and its writer forgets it, the reader takes it as not found, and no check sees it.

### The enrichments of the 3 test judges

The words of the 9 enrichments that the 3 judges and the screen read. Every one passes its declaration on the stored runs (*measured*).

| Name | Target | Items |
|---|---|---|
| `slice` | the class | `section` (name) with `line` (text, place?) and `joinsAnotherApplication?` |
| `outsideDeclaration` | the class | `line` (place, text). No item means: somebody looked and found none |
| `testFriction` | the class | `friction` (kind, place, text) |
| `chainGroup` | every method of the group that has a record | `method` and `stop?` (name, place), each with `start?`, `callersOutside` (value), `calledAt?` (name, place) and `line?` |
| `loopsThatReachTheEndMethod` | the changed methods on the path of a loop, and the end method, each id 1 time | as in the declaration above |
| `ioRules` | the run | `rule` (name, value) with `calledMethod` (name) |
| `changedLinesOfTheFiles` | the run | `file` (place) with `changed?` (place), `removedAfter?` (place) and `added?` |
| `coreOperation`, `inOutOperation` | the abstractions of the operation | `operation` (name, place) with `section` (name), and `line` in it |

**The end method is a record, also where nothing changed in it:** an abstraction with `reviewScope: context only`. So 2 end methods that the same changed methods reach in loops are 2 targets. Where the end method is itself the changed method, the target has 1 id, as in 3 of the 14 stored cases (*measured*). The loop itself can stand in a method that did not change, above or below the changed one. In the example `OrderList#showOrders` changed, and `OrderStore#findOrder` is there only as context:

```json
{ "id": "A3", "scale": "method", "name": "OrderList#showOrders", "namePlace": { "source": "order/OrderList.java", "fromLine": 11, "toLine": 11 },
  "places": [{ "source": "order/OrderList.java", "fromLine": 11, "toLine": 16 }] }
{ "id": "A9", "scale": "method", "name": "OrderStore#findOrder", "reviewScope": "context only", "namePlace": { "source": "order/OrderStore.java", "fromLine": 20, "toLine": 20 },
  "places": [{ "source": "order/OrderStore.java", "fromLine": 20, "toLine": 23 }] }

{ "name": "loopsThatReachTheEndMethod", "target": { "ids": ["A3", "A9"] },
  "items": [
    { "role": "endMethod", "id": "E1", "name": "OrderStore#findOrder", "place": { "source": "order/OrderStore.java", "fromLine": 20, "toLine": 23 } },
    { "role": "endCall", "id": "E1.1", "place": { "source": "order/OrderStore.java", "fromLine": 21 }, "text": "return connection.query(ORDER_BY_ID, orderId);",
      "items": [{ "role": "call", "name": "query" }, { "role": "calledOn", "name": "connection" }] },
    { "role": "reachingCall", "name": "OrderReader#readOrder", "place": { "source": "order/OrderReader.java", "fromLine": 8 }, "text": "return orderStore.findOrder(orderId);",
      "items": [
        { "role": "call", "name": "findOrder" },
        { "role": "loop", "kind": "for", "place": { "source": "order/OrderList.java", "fromLine": 12 }, "text": "for (String orderId : orderIds) {",
          "items": [
            { "role": "direction", "value": "calls" },
            { "role": "changedMethod", "name": "OrderList#showOrders" },
            { "role": "hop", "name": "OrderList#showOrders", "place": { "source": "order/OrderList.java", "fromLine": 13 }, "text": "orders.add(orderReader.readOrder(orderId));",
              "items": [{ "role": "call", "name": "readOrder" }] }] }] }] }
```

## 4. Calls, answers and results

### QuestionCall and Answer

**Hides:** how the hash of a call is made, so that the 3 scripts that build a call make the same one.

| Field | Meaning | Reader |
|---|---|---|
| `callHash` | made of the message, the answer form, the model, the effort and the text of the agent. The message names a given file by the hash of its text, so a changed file gives another call | the answer folder |
| `target?`, `partNumber?` | what the call asks about, 1 CheckTarget. 12 abstractions that are sent together are 12 calls. `partNumber` is the inner part that a small question asks about | the step, the label |
| `resultIds` | the findings and covered paths that the second look asks about | the second look |
| `label`, `agentType`, `model`, `effort`, `message` | the agent file names the tools | the workflow |
| `answerForm` | the form of a small question, or the schema of an old judge as it is | check of the answer |
| `shownFields` | the fields that the message showed, with their line numbers | check of the answer |

A call has a `target` or `resultIds`. It has none of them where it is about the whole run or a text. The part of a text that such a call asks about, `{ ask, groupNumber, tableIndex?, listIndex?, sentenceNumber? }`, stands beside the call and not in it: the text stage keeps `{ call, askedPart }` in memory and works it out again when a run goes on.

**2 calls with 1 hash are asked 1 time,** and the call of the first target is kept with its label. The other target is not added. Each check builds its own call and finds the answer by the hash. The same holds for `resultIds`: 2 findings with 1 message of the second look are asked 1 time, and each finds the answer by its own call and gets its own attempt and its own verdict.

**The text of a target** is the id, or `<id> inner part <n>` where a `partNumber` is given; several ids are joined by a comma. 1 function writes it, for the label and for the key `abstraction` of an answers file that a person gives. The file of an answer is `{ call, answer, origin }`.

`createForAgent(agent, asked)` takes `agent`, which is `{ agentType, agentText, model, effort, answerForm }`, and `asked`, which is `{ label, message, shownFields, target?, partNumber?, resultIds? }`.

### What a check file can say beside a small question

A small question needs none of this, and its check file and its calls stay as they are. A question that gets a file, several abstractions or an old answer form uses 1 more key of the check and 4 more keys of a step. No key names a judge.

| Key | Of | Meaning |
|---|---|---|
| `listTargets` | the check | a function that gets the `AbstractionsFile` and the enrichments that scripts made, and gives a list of CheckTarget. It stands in place of `needs`. Without it the check is matched with each abstraction and each plain decision, as today. The targets stand before the plan is approved, so an enrichment that a model makes is not there yet |
| `writeFile` | a step | a function that gives the text of a file. The engine writes it into the folder `given-files` of the run and names it by the hash of its text |
| `batch` | a step | `{ size, readAnswer(answer, target) }`: up to `size` open calls of this question are sent together, and `readAnswer` gives the part of 1 target |
| `agent` | a step | the name of an agent file of the plugin, in place of the one that `ask` finds. `ask` still gives the id for the label |
| `answerSchema` | a step | the JSON schema of a present judge as it is, in place of `answer`. The script checks an answer by the words `type`, `properties`, `required`, `items`, `enum` and `minItems`, and stops before the first call on a word that it does not check |

**`agent` and `answerSchema` go** when the last present judge is split into small questions and the refuter, the verifier and the answer finder have an agent file and an answer form of this engine. The agent file that `ask` finds names its tools in its head, so a reader, a searcher and a free agent need no key.

- **What the functions get:** `writeFile(fields, answers, given)`, `writeMessage(fields, answers, given)`, `when(answers, fields, findTheOtherSide, given)` and `decide(answers, fields, findTheOtherSide, given)`. `given` holds `target`, `abstractionsFile`, `enrichments`, and for the message also `filePath`.
- **`fields` is there only for a target with 1 id.** So `decide` makes the citations and `reportedAt` of a target with several ids from `given`. A key that reads `fields`, such as `sees`, `about`, `scale` or `fieldsToShow`, stops the run on a check with a target of several ids. The script sees it when the targets are listed, before the plan is shown.
- **`sees` may be left out beside `writeMessage`,** and then counts as empty. `writeFile` counts as a function that reads earlier answers, so `after` may stand beside it.
- **`afterAnyOf` stands beside every one of these keys.** A function reads the answer of a branch with `?.`, because a branch that was not asked gives none.
- **The name of a file is its content.** 2 checks that write other texts never write over each other. A changed text gives another path, so another message and another call. No hash of a source stands beside the call.
- **An enrichment that the preparation of the run did not give:** where `given.enrichments` is asked for one that is not there, and a step of `prepare` has no answer, the step that asks has no answer either. No key names the enrichments of a step, because the read tells it.

**A batch is only a way to send.** Each target has its own call, its own hash and its own answer. The call is written as if its target was asked alone. When a stage is sent, the open calls of 1 `ask` are put together, up to `size`, in the order of the checks and of their targets. `writeFile` and `writeMessage` of a step with `batch` get `given.parts`, a list of `{ target, fields, answers }`, in place of `target`: 1 part for the call, and all parts of the batch for what is sent.

- **A part that is missing, or that names another target, leaves its call open.** It is asked again as any other call, and is `not judged` when it may not be asked any more. The other targets keep their parts. So a late answer changes no other call.
- **1 question in 2 stages:** each stage sends batches of its own open calls. A target that the first stage asked with the same message has its answer already and is not sent again. Where the message of the second stage reads an earlier answer, it is another call.
- **The same target under 2 checks** is 1 call, as today, and each check reads the 1 answer. 1 judge that answers 2 checks is a step of each check.
- **The plan counts what is sent,** and not the calls. Its averages of tokens are for each model, because a judge on Sonnet reads and writes more than a small question on Haiku.
- `batch` never stands beside `about`.

**`decide` may give the places itself:** `{ why or consider, claimWhenProved?, citations, reportedAt?, confidence?, inChange?, judgeAnswer? }` in place of `cites`, because an old judge answers with lines and not with numbers of shown fields. It may also give the cause of a `not judged`. Where it gives a finding and a missing answer on another target, the state is `fail`, and the result names the missing answer beside it in `unansweredTargets`.

```js
export const loopedCall = {
  id: "LI/loopedCall",
  failure: "Looped I/O",
  listTargets: (abstractionsFile, enrichments) => enrichments.listEnrichments(LOOPS_THAT_REACH_THE_END_METHOD).map(({ target }) => target),
  steps: {
    judgeTheLoops: {
      ask: "LI5-loops-that-reach-a-request",
      agent: "review-judge-performance-io-paths",
      when: (answers, fields, findTheOtherSide, given) => holdsACallThatRunsIo(given),
      writeFile: (fields, answers, given) => writeLoops(given),
      writeMessage: (fields, answers, given) => writeTaskOfTheLoops(given.filePath),
      answerSchema: LOOPS_ANSWER_SCHEMA,
    },
  },
  decide: (answers, fields, findTheOtherSide, given) => findLoopedRequests(answers.judgeTheLoops, given),
};
```

**The slots of a run** take `agent`, `answerSchema` and `writeFile` too. A slot whose `writeMessage` gives nothing asks nothing.

| Slot | What it can say |
|---|---|
| `prepare` | `{ steps, createEnrichments(answers, given) }`. Its steps have no target. A second round is a step with `after` and `when`. The enrichments are made from the saved answers each time and are not stored a second time. Where only the first round has an answer, they are made from that one |
| `answerQuestions` | the answer finder, 2 times: before `refute` and after `verify`, by the rules of the second look. May give `groupResults` |
| `refute` | asks about 1 result |
| `verify` | may give `groupResults`, a function that gives lists of result ids. Without it the results on 1 record are 1 list |

**A folder of checks that is not shipped** may hold a file `Failures.mjs` that adds markers of failures, such as Over-Extraction. The shipped list does not grow, because `findings.json` names each failure of that list that was not asked about.

### CheckResult

1 check on 1 target. **Hides:** how its state follows from what it found.

| Field | Meaning | Reader |
|---|---|---|
| `target`, `checkId`, `failure` | | report, graders |
| `findings`, `coveredPaths` | | merge, report |
| `notCheckedReason?` | NotCheckedReason, never beside a finding | report |
| `unansweredTargets?` | beside a finding only: the other targets whose answer is missing | a reader of `results.json` |
| `steps` | for each step its name, its state, its calls and what it read | evals |

**The state** is `fail`, `to consider`, `pass`, `not judged` or `not asked`. It is worked out and never set, in this order:

1. 1 or more failures give `fail`, also where an answer is missing. The steps show which one. The questions of the check stay beside the failures.
2. Else a missing answer gives `not judged`. A question that the check found beside it is dropped, because the missing answer could settle it.
3. Else 1 or more questions give `to consider`.
4. Else a check that asked 1 or more steps gives `pass`, also where an earlier answer closed a later step.
5. Else it is `not asked`.

`notCheckedReason` stands exactly with the states of 2 and 5. `results.json` holds the state for its readers.

**NotCheckedReason** is `{ cause, unansweredStepNames?, unansweredTargets?, narrowedAt? }`. **Hides:** which cause gives which state, and it refuses a detail of another cause.

| State | Cause | Detail |
|---|---|---|
| `not judged` | `an answer is missing`: no agent answered, or no answer fitted its form | `unansweredStepNames`: text[], 1 or more names of steps or slots |
| | `an answer on another target is missing` | `unansweredTargets`: CheckTarget[], 1 or more |
| | `left out by what was prepared`: the preparation was answered and says nothing of this target, such as an end call that no I/O rule names, also where a second round has no answer | none |
| `not asked` | `narrowed by the project` | `narrowedAt`: StatedText, the line of the project's rule with its file as `source`, a path from the root of the project. It has no line number, because nobody reads one |
| | `removed`, `given as context`, `mentioned in passing`, `listed by a template`, `named by a standard`, `named in code`, `stated only in part`, `not an outermost name` | none |
| | `less than the check needs`: the record lacks a field that the check needs, or no step of it applied | none |

A new cause comes with the script that writes it, such as a search that was cut off.

**The order:** check results and standing findings are sorted by the place of 1 id in the order of `listAbstractionsAndDecisions`, and then by `checkId`. For a check result it is the id of its target that comes first there, and for a finding `reportedAt.recordId`, or the first id of its target where the place of the report names no record. Where 2 findings are equal in both, their numbers decide: a finding of a check result has its own, a finding that was joined by keeper has that of its first member, and one that was joined by a citation that of its last.

**`plan.json`** holds `pairs`, a list of `{ checkId, target }`, and `unsent`, a list of `{ checkId, target, notCheckedReason }`, in its version 2. A run that began before must be planned again, which the changed hash of the plan asks for anyway.

### Finding

**Hides:** when 2 citations are the same.

| Field | Meaning | Reader |
|---|---|---|
| `id` | `F1`, `F2` and so on. The script gives it after every check has its result: first to the findings of the check results in their order, then to those of the join. It holds inside 1 `results.json` only, so nothing outside the run keeps it | join, decided findings, second look |
| `number?` | the number in the report of the code review; it comes with the pass | report |
| `checkId`, `failure` | | report |
| `target` | all ids of the pick, so the second look finds the same enrichments | refuter |
| `reportedAt` | ReportedPlace: `{ place, shownName, recordId? }`, the 1 place of the report, such as 1 field of the pick. It never names a record that is context only, narrowed or removed: the script stops on one that a check returns, and the join never moves a finding to one. Such a record may be shown as context, and a citation may name it | report |
| `state`, `claim` | `fail` or `to consider`, and its sentence | report |
| `citations` | Citation[]: `{ field, recordId?, place, text? }`, the lines that prove it | join, report |
| `lines?`, `shownEvidence?` | what the report prints beside or in place of the claim | report |
| `keeper?` | the id or the name of what keeps the data of this finding | join |
| `confidence?` | `high`, `moderate`, `low` | report |
| `inChange?` | false makes it a question | report |
| `claimWhenProved?` | the claim that a question takes once it is proved | second look |
| `checkIds?`, `undecidedCheckIds?` | only on a finding that a `combine` made: all its checks, and those that the project has not decided yet | report, list of decided findings |
| `joinedInto?` | the id of the finding that took this one in | report |
| `joinedRecordIds` | the other abstractions and decisions that a joined finding is about | report, list of decided findings |
| `alsoAt?` | ReportedPlace[]: the other places of the same finding. the pass adds it | report |
| `judgeAnswer?` | the finding as an old judge gave it | refuter, verifier |

`recordId` names an abstraction or a decision, because `id` is the finding's own.

### The join of findings

A script joins the findings of a run after every check has its result. The declaration of a check says whether the check joins (`joinsFindings`), so the script asks the check and not the finding. 2 citations are the same with the same record, place and text, so 2 cells of 1 row stay 2.

1. **By keeper, for every check.** Findings of 1 check with 1 keeper are 1 finding. A finding with no keeper counts as kept by its own record. **A group is joined only where 1 or more of its findings name a keeper,** so 2 findings of 1 check on 1 record that name none stay 2. Failures and questions are joined apart, and a failure and a question never join here. The new finding stands at the keeper where it is a record, else at the record of the first one.
2. **By a shared citation, only for a check that joins.** Failures of 1 check that share a citation are 1 finding, over any chain: where the first shares one with the second and the second with the third, all 3 are 1. The new finding stands at the first cited record that is judged, which is one that is not context only, narrowed or removed. Where no cited record is judged, it stays at the place of its first member. A failure that shares nothing goes through this rule alone, so it moves in the same way. A keeper that is not judged takes no finding either.
3. **A question into a failure.** For a check that joins, a question that shares a citation with a failure of rule 2 goes into it. The failure stays as it is: the claim and the citations of the question are not taken over, and the question keeps only `joinedInto`.
4. **The questions that are left** are joined among themselves by rule 2.

A join never changes a finding. It makes a new one, and each member gets `joinedInto`. **A new one is made only where it says something else:** it has 2 or more members, or it differs from its 1 member in the record, in `joinedRecordIds`, in the citations or in `shownEvidence`. Else the member stands as it is. The members of rule 2 are what rule 1 leaves, and the first member is the first in the order of the findings. The new finding has these fields:

| Field | By keeper | By a shared citation |
|---|---|---|
| `checkId`, `failure`, `state`, `target`, `lines` | of the first member | the same |
| `citations` | each citation of the members once, in the order of the source | the same |
| `claim` | each different claim once, in the order of the members | from the member that cites the most; where 2 cite equally many, the one on the first cited record leads. A claim is left out where all its citations are already told |
| `shownEvidence` | of the first member | only the lowest rank, where a member has a rank; else of the first member |
| `joinedRecordIds` | the records of the members | the records of the members and every cited record |
| `keeper` | none | none |

`joinedRecordIds` leaves out the record at which the new finding stands. Rule 2 takes the record of a member and not the `joinedRecordIds` of that member.

### results.json

| Key | Holds | Reader |
|---|---|---|
| `version`, `sources` | 5, and the paths | every reader |
| `checkResults` | CheckResult[], with their findings before the join | graders, evals, report |
| `joinedFindings` | the findings that the join and a `combine` made. Such a one can stand at a record on which its check has no result | report, graders |
| `decidedFindings` | `[{ resultId, decision }]`: what the project has decided about a standing finding. A decision about a title counts for its decision too | report |
| `refutationAttempts?`, `verdicts?` | the second look, by `resultId`, only where a slot gave one | report |
| `missingLooks?` | `[{ resultId, slot, isNotFilled? }]`: what the second look owed and did not give | report, `findings.json` |
| `droppedVerdicts?` | `[{ verdict, reason }]`: a verdict that does not count, and why | evals |
| `slotCalls` | `[{ slot, callHash, label, answer? }]`: the calls beside the checks | evals |
| `ownSection?` | what a script adds to the report on its own | report |

**The standing findings** are those of both lists with no `joinedInto` and that no verdict rejects. The second look runs after the join, so only a finding with no `joinedInto` gets a verdict, and a rejected one stays in its list. A `reject` counts only with a `fact`; without one the finding is kept. The report and `findings.json` show only these, and no list of `results.json` repeats them.

**2 files for people keep their form:** `findings.json`, version 5, and the file of decided findings that a project keeps. Both name a finding by `checkId`, `abstractionId` and its sentence. A script writes `findings.json` from the standing findings, with the failures and the questions in 2 lists as before. `abstractionId` there may hold the id of a plain decision, as it does today.

### CoveredPath

A good result: a path that a test covers. `{ id, number?, checkId, target, reportedAt, test, callingTestNames, outcome, citations }`. `test` is a ReportedPlace. Readers: report, refuter. A rejected path becomes a finding of its check at the same place, with `claimWhenRejected` as its claim, where `decide` gives it beside the outcome. Without it the report names the path as not covered, with the fact.

### The second look

| Record | Fields | Reader |
|---|---|---|
| `RefutationAttempt` | `resultId`, `isRefuted`, `line`, `rule?`, `reason` | the message to the verifier, report |
| `Verdict` | `resultId`, `ruling` (keep, lower, combine, reject), `fact`, `confidence?`, `whatWouldConfirm?`, `inChange?`, `checkIds?`, `summary?` | report |

**Hides:** which agent looked again. A refuter gets 1 id in `resultIds`, a verifier those of 1 list. The message to the verifier is written from the attempts on these ids. It is asked only where 1 or more of these attempts refuted. The engine stops where that message does not change with its attempts, because an old verdict would then stand for a new refutation.

**The order of the second look** is 4 stages:

1. **Answer finder on the questions.** It looks for the line that settles an open question. An answer that proves the question makes it go to the refuter as a finding, with its found line in the message of the refuter and of the verifier. An answer that clears it closes it. An answer whose quoted line stands in no file under the source root counts as none. An answer that leaves 1 case open leaves the question open, also where it proves another case, and its own open question stands in `whatWouldConfirm`. A question on a copy in another application is never proved. A proved question takes `claimWhenProved` as its claim, where the check gives one.
2. **Refuter,** on each failure and each proved question.
3. **Verifier,** on each list with a refuted one.
4. **Answer finder on what the verifier lowered.** It gets a finding that the verifier lowered and for which it named in `whatWouldConfirm` the line that it did not have, only where the answer finder had no answer on it before. Proved, the finding keeps the confidence of the judge. Cleared, it is rejected. With a case open, it stays lowered, and the open question of the answer finder stands in `whatWouldConfirm`. This holds also for a finding that a `combine` names: cleared, it leaves the combine.

**What the answer finder settles is a `Verdict` too:** a script writes a cleared result as `reject` and a proved one as `keep`, with the quoted line as the `fact`. Where the verifier ruled before, the later verdict counts. Of 2 verdicts of the verifier on 1 finding the first counts, and the other one is written down as dropped.

**An answer of the verifier with no valid verdict on a refuted result** is no answer, and the call is asked again. A result that an answer leaves out, or that no slot looked at, stays as it is, and the report and `findings.json` say that it was not challenged.

**`inChange: false`,** from the check or from a verdict, makes a finding a question, because it speaks of code that the change did not touch.

**A question that the join took into a failure** stands again on its own where the failure is rejected, because the fact speaks only of the failure.

**A `combine`** makes 1 new finding of several, as the join does.

- **It holds** with a `summary`, and where the finding of the verdict and its `checkIds` name 2 or more failures of the list of the verifier. 2 failures of 1 check count too. A question and a finding that an answer cleared are never in it. Where it does not hold, each finding stays on its own.
- **The first one wins:** a check that 2 combines name belongs to the first, in the order of the finding numbers, and the second holds only where 2 or more failures are left for it. A `combine` also wins over another verdict on a member, such as a `reject`.
- **The new finding** stands in `joinedFindings` with the summary as its claim, and each member gets `joinedInto`. It takes `checkId`, `target` and `reportedAt` from the member whose check comes first in the order of the checks. Its `confidence` is the lower of the word of the verifier and of the lowest member. `inChange` is the word of the verifier where it gives one, else true where 1 member has it. It gets no second look.
- **A decision of the project closes it only where each of its checks is decided.** `checkIds` lists them, because the new finding has 1 `checkId` of its own. Until then it stays open in the report, which names the checks in `undecidedCheckIds`.

## 5. The public methods

A `find...` gives `undefined` where nothing is there, and a `list...` gives an empty list. `Abstraction`, `Decision` and `SourcePlace` are plain data, so each of their entries below is a function that takes the record first.

```text
Abstraction
  createShownName(shownNameOfTheEnclosing)     text; the 1 rule for a class, a method, a field and a local value

Decision
  readId()                                     its own id, or the id of its title
  findAbstractionAround()                      the id of the title, or of the abstraction in which it stands, or undefined
  createShownName(title)                       the name of the title, or the first sentence

SourcePlace
  createKey()                                  text
  readHeading()                                text, empty where no heading stands above
  readLastLine()                               toLine, or fromLine where no toLine stands
  isInCode()                                   true, but for the ending of a document
  sharesALine(otherPlace)                      true or false

AbstractionsFile                               hides the maps from ids to records
  static readFile(filePath)                    AbstractionsFile
  static createFromJson(content)               AbstractionsFile; stops on a wrong form
  findAbstraction(id)                          Abstraction or undefined
  findDecision(id)                             Decision with this id or this title, or undefined
  findChange(abstractionId)                    AbstractionChange or undefined
  resolveSourceRoot(baseFolder)                the full path of the folder of the sources
  listSources()                                [{ path, lineCount }]
  listAbstractions()                           Abstraction[], in the order of the file
  listInnerAbstractions(abstractionId)         Abstraction[], in the order of the file
  listEnclosingAbstractions(abstractionId)     Abstraction[], from the nearest one up
  listDecisions()                              Decision[], in the order of the file
  listDecisionsOfTheAbstraction(abstractionId) Decision[] with an id, that stand in it
  listAbstractionsAndDecisions()               Abstraction[] and the decisions with an id, in the 1 order of both lists
  listRelations()                              Relation[], in the order of the file
  listOutgoingRelations(recordId, kind)        Relation[]
  listIncomingRelations(recordId, kind)        Relation[]
  convertToJson()                              the content of the file

StatedTextsCheck      listFailedSpans(abstractionsFile, sourceTexts)          the texts that do not stand in their lines
FailedSpansRemoval    removeFailedSpans(abstractionsFile, failedSpans)        AbstractionsFile without them

CheckTarget
  createKey()                                  text, the same for the same ids in another order

EnrichmentDeclaration
  createEnrichment(items, target)              Enrichment; stops on a wrong word

EnrichmentItems
  findByRole(role)                             EnrichmentItem or undefined; stops on a role that is not declared
  listByRole(role)                             EnrichmentItem[]; stops on a role that is not declared
  listPlacedTexts()                            StatedText[] of all items, for the check that a cited line exists

EnrichmentsFile                                hides how a target is compared
  static readFile(filePath, declarations)      EnrichmentsFile
  static createFromJson(content, declarations) EnrichmentsFile
  addEnrichment(enrichment)                    nothing; stops on a second one with the same name and target
  findEnrichment(declaration, target)          Enrichment, or undefined where nobody looked
  findEnrichmentOfTheRun(declaration)          Enrichment, or undefined where nobody looked
  listEnrichments(declaration)                 Enrichment[]
  convertToJson()                              the content of the file

QuestionCall
  static createForAgent(agent, asked)          QuestionCall with its hash
  createSchema()                               the schema for the workflow

AnswerFolder                                   hides the files
  findAnswer(callHash)                         the answer, or undefined where none was saved
  saveAnswer(call, answer)                     nothing
  saveFrozenAnswer(call, answer)               nothing
  saveFailedAsk(call, failedAsk)               nothing
  listFailedAsks(callHash)                     the failed asks of 1 call
  holdsAnswersOfAModel(), holdsFrozenAnswers() true or false

AnswerIntake          saveAnswers(answerFolder, calls, returned, askId)       checks each answer against its form, keeps it or the failed ask, and gives the counts
PendingCalls          listPendingCalls(answerFolder, calls)                   the calls to ask again; owns how often a call is asked again
Sendings              createSendings(openCalls)                               [{ calls, message }]; puts the open calls of 1 question together, and reads the part of each call out of the 1 answer

CheckResult
  determineState()                             CheckState
  convertToJson()                              the content for results.json, with the state

NotCheckedReason
  determineState()                             not judged or not asked

Finding
  isAQuestion()                                true with the state to consider
  sharesACitation(otherFinding)                true or false
  createFindingWithItsJoin(standingFindingId)  the same finding with joinedInto

Citation
  createKey()                                  text
  static listEachOnceInPlaceOrder(citations, sourcePaths)    Citation[]
```

## 6. Examples

### A class in code

```json
{ "id": "A5", "scale": "class", "name": "OutgoingShipment",
  "namePlace": { "source": "shipping/OutgoingShipment.java", "fromLine": 6, "toLine": 6 },
  "places": [{ "source": "shipping/OutgoingShipment.java", "fromLine": 6, "toLine": 14 }],
  "enclosingAbstractionId": "A1", "applicationRole": { "boundaryRank": "module boundary" } }

{ "abstractionId": "A5", "kind": "created", "kindByItsLines": "created" }

{ "name": "slice", "target": { "ids": ["A5"] },
  "items": [{ "role": "section", "name": "ownLines", "items": [
    { "role": "line", "place": { "source": "shipping/OutgoingShipment.java", "fromLine": 6 }, "text": "public record OutgoingShipment(" },
    { "role": "line", "place": { "source": "shipping/OutgoingShipment.java", "fromLine": 7 }, "text": "        String id," }] }] }
```

### Several abstractions

The script takes the siblings in the folder `refund` and finds 2 names that differ by 1 word.

```json
{ "name": "membersAndCommonLines", "target": { "ids": ["A8", "A9"] },
  "items": [
    { "role": "type", "recordId": "A8", "name": "CardRefund", "items": [{ "role": "member", "name": "orderId" }, { "role": "variantWord", "value": "card" }] },
    { "role": "type", "recordId": "A9", "name": "VoucherRefund", "items": [{ "role": "member", "name": "orderId" }, { "role": "variantWord", "value": "voucher" }] },
    { "role": "namePattern", "value": "*Refund" } ] }

{ "id": "F1", "checkId": "TV/variantTypes", "failure": "Type per Variant", "target": { "ids": ["A8", "A9"] }, "state": "fail",
  "claim": "CardRefund and VoucherRefund are 1 refund with a kind.",
  "reportedAt": { "shownName": "CardRefund", "recordId": "A8", "place": { "source": "refund/CardRefund.java", "fromLine": 3, "toLine": 3 } },
  "citations": [{ "field": "types", "recordId": "A9", "place": { "source": "refund/VoucherRefund.java", "fromLine": 3, "toLine": 3 } }], "joinedRecordIds": [] }
```

### A decision with no abstraction

```json
{ "id": "document:/an-order-over-500-euro-needs-a-second-approval",
  "statements": [{ "text": "An order over 500 euro needs a second approval.", "place": { "source": "request.md", "fromLine": 1, "toLine": 1 } }] }
```

### The name of a skill with its content

```json
{ "id": "design:/ship-orders", "name": "ship-orders",
  "namePlace": { "source": "SKILL.md", "fromLine": 2, "toLine": 2 },
  "places": [{ "source": "SKILL.md", "fromLine": 2, "toLine": 2 }],
  "visiblePart": { "text": "Packs paid orders and hands them to the carrier.", "place": { "source": "SKILL.md", "fromLine": 3, "toLine": 3 } },
  "body": { "availability": "must be opened" } }
```

It has no scale and does not carry `namesTheSubject`, so its name is asked as a promise. A person chose the id of this example; a script that reads the file gives the id `document:/`, as for each outermost abstraction of a document. **The place of the name says that it is no title.** Line 2 is the line `name: ship-orders` of the front matter, and line 3 is its description. A script gives `namesTheSubject` only to a name whose place is the line of a heading. Where a writer cites the heading `# ship-orders` instead, the name is taken as a title, and `"naming": { "namesTheSubject": false }` says that it is not. Its steps are abstractions of their own that name it in `enclosingAbstractionId`.

## 7. The reasons

### Ruled, by D524 (yy)

1. The field is `scale`, and a thing with no rung on the ladder leaves it out. A deployable service has the scale `system`.
2. There is no record of a group. The script of a failure picks several abstractions from the siblings or along `calls`.
3. Every enrichment has 1 generic form, and each name declares its words.
4. A decision and a change are records of their own beside the abstraction.
5. Whether a thing is code is a fact that a script reads, and never a first level that sorts.
6. The visible part and the internals of an abstraction keep these names and their sense in the book.

### Choices that a builder must not undo

| Choice | Reason |
|---|---|
| A target holds 1 or more ids, and a call holds 1 target | 11 methods that are judged together get 1 answer, and 12 screened classes get 12, each with a call of its own. A plain list of ids cannot say which |
| `Finding.target` keeps all ids, and `reportedAt` names 1 field | else the refuter looks for an enrichment about 1 field and finds none |
| Nobody who decides is stored | a script works it out: 1 stated owner decides first; else the abstraction around a line of code; else nobody is known and a question asks |
| `namePlace` is required, also on code | the question whether a thing is code reads it |
| Only `enclosingAbstractionId` is stored | the same link in 2 places can disagree. The order of the inner abstractions follows from the list of the file, with 0 differences in 237,705 abstractions (*measured*), so nobody sorts that list |
| The change stands in a list of its own | the change comes and goes with the run, and most abstractions of a document have none |
| `naming`, `body` and `applicationRole` in place of 1 list of facts | each mark says something of another part, and 1 list of all marks has no name that tells what it holds |
| `mention`, `reviewScope` and `lacksATestRunner` are fields | a part with 1 field hides nothing. `reviewScope` is a choice of the run and no property of the thing |
| `limitedTo` is a list and belongs to the change | the scripts work it out from the changed files, and 2 of its values stand together in stored folders |
| the hidden dependency and the interaction assertion are an enrichment, `signsInTheReviewedLines`, and no mark of the change | a run of named files has both and has no change. And an enrichment says "no script read the lines" apart from "read, and nothing found" |
| `internals` stays 1 text with its whole range | 2 readers need the range. The part about the heading itself is an enrichment |
| `namesTheSubject` stays, and no mark names the heading or the root | every reader needs the meaning of the name and not its form |
| `titleAbstractionId` in place of an id | a heading can be the title of its own decision. Without the field, 1,106 stored calls change (*measured*). A second id for the same thing would change the labels of its calls, and the report, the decided findings and the narrowings would each have to know both |
| A changed or limited rule is an abstraction with a title | no script writes such a rule: 0 changes, relations, inner things and pairs on 127,621 rules of 29,850 stored files (*measured*). So `Decision` needs no field for what only a person can write |
| The 2 lists are put together and never sorted | a sort would change the order that a person gave. In the 5 of 12 stored document runs where the new order differs from the old one, every call, report and `findings.json` is equal, and the 308 stored code runs keep their order (*measured*) |
| `findings.json` keeps its form | people and other skills read it, and a new form gives them nothing |
| The target of the loops holds the changed methods on the path and the end method | with the changed methods alone, 3 of 7 stored runs give 2 enrichments with 1 name and 1 target (*measured*). With the end method alone the target would be context only, and nothing would be judged |
| A judge needs keys of a step and no kind of step of its own | 1 small script with these keys, which names no judge, gives all stored messages of the 3 judges and the screen (*measured*) |
| A batch is a way to send and no call of its own | with 1 call for 12 targets, 1 late answer moved every batch after it, and 0 of 2 stored answers fitted any more (*ran*). With a call for each target, 23 of 24 answers stay and only the missing one is sent |
| A given file is named by the hash of its text | with a number in the name, 2 checks of 1 judge wrote over each other's file, and a call read the wrong class (*ran*) |
| `boundaryRank` is a word from a closed list | a number would lose the word that the judge reads |
| `returns` is a kind of relation | it has every field of one. So each reader names the kinds it means, or a sent answer counts as work of its sender |
| `recordId` beside `id` | a finding and an item have ids of their own |
| `keeper` and not an id of a keeper | it can be a name that no abstraction has |
| `role` and `kind` of an item are 2 words | an item can have a kind of its own, such as the kind of a loop |
| A missing enrichment and one with no items are 2 things | the first was not looked for, and the second was looked for and not found |
| The state of a check result is worked out and never set | a pass that holds a failure can then not be written |
| A group of findings is joined by keeper only where 1 or more of them name a keeper | without this condition 471 of 4,010 stored runs differ (*measured*) |
| A failure of a check that joins moves to the first cited record that is judged, also alone | today's join does so, and most findings that it makes come out of 1 finding |
| `RS/checks/check-result/` stands apart from the joins in `RS/results/` | else the folders `ask` and `results` import each other |
| A small shape inside a record gets no class | a class with no behavior adds a name and hides nothing |
| `confidence` is a word and no number | every stored finding holds `high`, `moderate` or `low` |
| The segment `generic-abstraction` of an id stays, as a constant of its own | it stands in an id where a name leaves nothing. A new text would change stored ids |

### Where the scale is not enough

- **`isAFileOfFunctions`:** a file of functions has the scale `class`, but the first line of its judge file says `file`.
- **`body.availability`:** a planned class has the ending of a code file and no body, so the performance judge must not run on it.
- **A section of a document** has no scale. The chooser of a document run takes sections by their text and never by a missing scale.

## 8. The requirements of the epic

| Requirement | How the records meet it |
|---|---|
| E01-REQ-01 Forms kept | `answerForm`, the id of the question in `label`, `checkId`, and 1 script for each failure stay. The input form moves from version 4 to 5 |
| E01-REQ-02 Subjects | `CheckTarget` with 1 or more ids of abstractions or a decision; 1 `reportedAt` for each finding |
| E01-REQ-03 Decision | `Decision`, with `statements`; its enclosing abstraction may be missing. The same rule under 2 abstractions is 2 records, and a question finds that they are 1 rule. The pass writes no decision for the present judges: the present judges start from a changed abstraction and name the decision themselves, so the code review only prepares places that may hold the same decision. For the small questions the writer makes the lines that decide into decisions, by 14b-6 |
| E01-REQ-04 Inputs of a question | text: `message`, written from records and `Enrichment`; file: written by `writeFile`, named by the hash of its text and named in the message. An enrichment is found by its name and its target, so it is reused |
| E01-REQ-05 Once for a run | an `Enrichment` without `target`; a model may write it: the steps of the slot `prepare` give the answers, and `createEnrichments` turns them into items |
| E01-REQ-06 Any agent | the head of the agent file names the tools. Until the last present judge is split, the key `agent` of a step names its agent file |
| E01-REQ-07 Old answers | `answerSchema` of a step takes the schema of a judge as it is, `answerForm` of the call holds it, and `judgeAnswer` keeps its finding |
| E01-REQ-08 Free tree | no data structure: the order of steps is code. `CheckResult.steps` holds any number of steps |
| E01-REQ-09 Batch | the key `batch` of a step: up to 12 calls are sent as 1 message |
| E01-REQ-10 Ends | `CheckResult.determineState`, with `NotCheckedReason` for the 2 states that are "not checked": `not judged` was asked, `not asked` was not |
| E01-REQ-11 After the answers | `Finding`, `RefutationAttempt`, `Verdict`. The verifier gets the `resultIds` of 1 list, and its message is written from the attempts on them. What the answer finder settles is a `Verdict`; its cases stay in its `Answer` |
| E01-REQ-12 Good results | `CoveredPath`, in `CheckResult.coveredPaths` |
| E01-REQ-13 Changed file | the name of a given file is the hash of its text, and the message holds that name, so `callHash` changes with it. A file that an agent opens on its own is not in it, so such an answer is reused only in its own run folder |
| E01-REQ-14 Form is a fact | no field for it: `namePlace` tells it, and no record is sorted by it |

## 9. The pass

By D524 (zz) the code review moves onto the new data and the new engine in 1 pass, on a branch of its own that starts from the parts 10a to 10g. The present review stays whole on the main local branch. Nothing in the branch reads the new form back as the old words, no old path stands beside the new one, and no option chooses. Epic 1 made the engine ready.

### The end state

The review has 4 commands. `extract` stays. `plan` replaces `prepare`: it writes the files of the run and picks what is asked. `next` writes each stage of calls, which the workflow `abstraction-review-ask.js` sends. `results` replaces `merge` and `render`. The counts are production code without tests (*ran*).

| Group | Files | Lines |
|---|---|---|
| **Stays as it is:** 500 files of `RS` outside `RS/review/`, and 52 of it, such as slices, lookups and references | 552 | 30,923 |
| **Writes or reads the new form:** 31 files that build the records and walk the code graph, and 22 of the report | 53 | 8,879 |
| **Moves into the judges and the findings:** texts of messages, the choice of what is judged, I/O rules, cost plan; from the merge the lines, the groups of fixes, the questions | 49 | 5,444 |
| **Deleted, because the engine does it:** `PrepareStep`, `MergeStep`, waves, batches, returns, the hand-off to the verifier, the 4 `…CodeUnderReview.mjs`, the tree and its reader of old words | 26 | 2,751 |
| **Deleted:** the workflows `review-judge.js` and `review-verify.js` | 2 | 1,327 |
| **The engine,** moved, with 10 small changes | 150 | imports only |
| **`code-run/`:** its work goes into the writer, and the folder goes | 15 | 1,322 |
| **`runReview.mjs`, and 7 of the 164 scripts of `design`** | 8 | 1,581 |

So 110 files with 15,900 lines are changed by hand. **The tests are the larger half:** about 185 of the 421 test files name a file that changes or goes, with 45,000 lines, and 97 of them name a deleted one. The fake run, 3,561 lines, checks the 2 deleted workflows. A test of a deleted file is not ported: a case that names a behavior goes to the file that has it now.

### The folders in the end

```text
review/
  analyse-abstractions/
    Run.mjs             the I/O screen, the answer finder, the refuter, the verifier
    simplicity/         incomplete-mental-model/IM.mjs  prediction-failure/PF.mjs  compression-failure/CF.mjs
                        unnamed-part-failure/UP.mjs  open-construct-overload/OC.mjs
    design/             over-extraction/OE.mjs  scoped-parameters/SP.mjs  leaked-details/LD.mjs
                        missing-boundary/MB.mjs  type-per-variant/TV.mjs
    correctness/        exclude-illegal-states/IS.mjs  protect-the-state/PS.mjs  remove-edge-cases/EC.mjs
                        remove-hidden-dependencies/HD.mjs  validate-at-the-boundary/VB.mjs  fail-fast/FF.mjs
                        test-behavior/TB.mjs  integration-test-needed/IT.mjs  unit-test-needed/UT.mjs
                        unit-test-to-remove/RT.mjs  partial-path-test/PT.mjs
    performance/        looped-io/LI.mjs  repeated-retrieval/RR.mjs  excess-retrieval/ER.mjs  resource-recreation/RC.mjs
  scripts/
    code/  document/  files/  collections/                                              as today
    abstractions/  enrichments/  checks/  ask/  run-files/  results/  report/  cli/      the engine
    review/prepare/     the walks, and the writer of the 3 files
    review/judges/      the step of each of the 20 judges and of the screen, with their texts
    review/findings/    from the answer of a judge to a Finding; lines, groups, questions
    review/render/      review.md, review-evidence.md, review.sarif, the decided review
```

- **25 failures have 1 script each,** and 6 of them stand today. A present judge answers up to 5 failures, so its step stands once in `review/judges/` and each script names it. An equal message is 1 call.
- **By default `review` asks its present judges of code, of a folder of documents and of an abstractions file, and the small questions of 1 document and of a text in the request,** by D524 (aaa). `ChecksOfTheCodeReview.mjs` lists their checks. `ChecksByFailure.mjs` beside it lists the small questions, and a test holds that each check of the folder stands in exactly 1 of the 2 lists. *How `review` asks the small questions* says when they are asked.
- **A run folder** holds `abstractions.json`, `enrichments.json` and `run-facts.json`, all with no prefix.
- **In a document run they hold the sections that the judges read.** `extract` writes only `documents.json`, and `plan` reads the documents in memory, because nobody needs the records of that reader afterwards. A section has no enclosing id, because the messages show the sections flat.

### How `review` asks the small questions

**The source decides which questions are asked,** by D524 (aaa). `extract` asks the small questions of `--document` and `--text` with no further word, and the judges of every other source. `--by-failure` asks the small questions of code and of an abstractions file, and `--by-judges` asks the judges of 1 document or a text. The choice stands in 1 place of the scripts, `chooseTheReview` of `CommandOptions.mjs`. `SKILL.md` chooses the file of steps by the same rule, because the steps of the 2 reviews differ. `run-facts.json` keeps this choice, so `plan`, `next` and `results` need no word for it. It writes `report.md` and `findings.json`, in the form of today. It is no way back to the old review.

| The user | The command |
|---|---|
| asks to review **1 document or a text**, and no code, in any words | `extract --by-failure` with `--document` or `--text -`; the flag says what the default is anyway |
| asks for the **judges** of a document or a text, or asks of it what only they ask, such as whether it allows invalid states | `extract --by-judges` with `--document` or `--text -` |
| asks for a review **by failure**, or names `abstraction-review`, of an abstractions file or code | `extract --by-failure` with `--abstractions`, or the range or files of a code run |
| asks whether 1 decision is made in several places, whether a described flow sends 1 request for each item, or whether a text shows details that belong inside, of a document | the same. Today `review` sends these 3 to `abstraction-review` |
| asks whether the **name of a skill** says what the skill does | `extract --by-failure --document "<SKILL.md>"`, then `plan --checks PF` |
| names **1 failure alone**, such as Prediction Failure in this document | `extract --by-failure`, then `plan --checks PF` |
| wants **own checks**, and names their folder | `extract --by-failure`, then `plan --checks-folder "<folder>"` |

- **Every other request on code, a folder of documents or an abstractions file goes to the judges.** *Review this document* and *is Stock Keeper a good name for this part* go to the small questions.
- **A document has text questions before the plan.** `extract --return "<file>"` saves their answers and opens the next text stage, as `abstractions --return` does today. `plan` takes `--checks`, `--under`, `--checks-folder`, `--only` and `--answers`, and stops on them in a run that is not by failure.
- **On code,** `plan` asks no small check of Prediction Failure where `--checks` does not name it, as today.
- **`review/by-failure.md`** holds the steps, as `document-source.md` does for a document, and the words above. `SKILL.md` and its description name it.

### The packages

**A comes first. Then B to F are built at the same time.** A builder runs the tests of the own package and the sample. No package has a review or a full comparison.

| Package | It owns | It takes from | How it shows that it works |
|---|---|---|---|
| **A: the ground** | the move of the engine and its 10 changes; the keys of the 3 files with the form check; the function that numbers the judge calls; *The 20 judges* as data; all declarations; `ContextAbstractions.mjs`; the signatures between B and E; the 4 empty commands, with every option of `--by-failure`; the 2 lists of checks; the sample | `declarations.mjs`, `form11`, `form12`, `form13`, `new6/…/preparedFile.mjs`, `b14/ep` | 12 document runs and 5 code runs give equal calls after the move; the form check takes the sample and stops on planted faults; the trial of the prevention judge passes with the changed engine |
| **B: the records** | `review/prepare/` without walks and slices, 30 files; the work of `code-run/`; `extract`, and in `plan` the writing | 10a to 10g, `form11`, `b14/rules14.mjs`, `loops2.mjs`, `filter-cases.mjs` | its files equal the sample; the truth checks; the texts equal those of `code-run/` |
| **C: the enrichments** | `walks/`, `slices/`, `references/`: 56 files, of which 18 change | `form12`, `form13`, `lists-in-file.mjs`, `round3/truth.mjs`, `truth13` | the same |
| **D: the judges** | `analyse-abstractions/`, `review/judges/`, the filters, the cost plan and its keys, the model and effort of each judge, the writing of the cache of the I/O rules | the 34 files of the test judges in `run-eval`; `critic-pass/checks`; `judges.json` | from the sample, each message is equal |
| **E: the findings and the report** | `review/findings/`, `review/render/`, the second look, the decisions of a user, `results` | `findings.mjs`, `lines13l.mjs`, `decided-landed.mjs`, `unchanged3.mjs`; the second look of the test judges | from the sample and its stored answers, each report is equal |
| **F: around it** | first `design-writers.js`, `design-self-check` and `SelfCheckCost.mjs`; the 7 scripts of `design`; the headless runs of the suite; the readers of models and efforts; the skill texts and references, with `by-failure.md` and `cost-check.md`; the leave of `abstraction-review`, with the parity check; the graders; the fake run; the command of the proof | the compare commands of `run-eval`, `compare14.mjs` | the command is red on 1 planted fault for each row |

- **The sample** is about 20 stored and planted runs in the final form, made by the trial scripts, each with its code graph, its source files, its 3 files of the run, its messages, answers and reports. Together they hold all 20 judges, a patch, a document, a shape, a namespace, a removed class, a judge file with a second file beside it, a screen with no answer, cached I/O rules, a filter, a `decided-review.json` with its old folder, and answers of the answer finder. So C, D and E wait for nothing from B. It is a tool and no proof.
- **The 10 changes of the engine:**
  1. A check may have no step, for what a script finds alone.
  2. A step may write more files, each named by its hash.
  3. A text belongs to a record also at its `namePlace`.
  4. Where a screen gives no answer, its checks run and count as judged.
  5. The caller gives the list of checks.
  6. A check sees the facts of the run as `given.runFacts`, also in `listTargets`. Without them it knows no order, no mode, no filter and not the number of its call, such as `U12` in the head of each judge file.
  7. A step with the key `agent` may have 1 id that several scripts share. With an id for each script, items that only a later script screens get a batch of their own.
  8. The plan counts a shared step 1 time for each target. Today it counts 61 calls for 15, and the cost question comes too early.
  9. A check with `listTargets` may say that it also asks about a target of only context or only removed records. Today such a target is never asked, such as a method that did not change in a class judged whole.
  10. The 17 new markers stand in `FAILURE_BY_MARKER_MAP`.
- **2 rules for D,** from the trial of the critic, which gave 1 call for each item on 3 code runs (*ran*): a judge has 2 steps, one after the screen and one with no screen, because a step after a screen that was not asked is not asked either. And in the list of checks the prevention checks stand before Leaked Details, because this order is the order in a screen batch: the other way round 6 of 148 code runs get another message, and this way none.
- **2 jobs of F come first.** `design-writers.js` starts the 2 deleted workflows and runs `prepare`, `merge` and `render`. A workflow runs no command, so the agent `design-self-check` runs `next` between the stages. And without `ReviewCommands`, `HeadlessRun`, `judge-batch.js` and `verify-batch.js` on the new commands there is no smoke run and no full suite. The readers of models and efforts are `maintainer-settings.json`, the skills `test-agent-wording` and `audit-agent-bodies`, `review-scripts.md` and `agent-defaults.test.mjs`. They read `review/judges/` then, and no longer the workflows.
- **Shared files:** `runReview.mjs`, which A cuts into 1 file for each command, and the vocabulary.
- **After the join:** the proof below and the repair of its faults, 1 fresh reader on the joined result, the leave of `abstraction-review` on the yes of the user, the review by laminar with its fixes, the fold of the fixes into their commits, a smoke run of a few cases, and the full eval suite.

### The 20 judges

A script read this table from the 2 workflows and the catalog of checks (*ran*). Every agent is `laminar:review-judge-<judge>` on `sonnet`. The number is the check id of today, which stays in a message, an answer and a report, and the letters name the script.

| Judge | Effort | Check of today → script | Own fields of a finding | Beside `findings` |
|---|---|---|---|---|
| `simplicity-variable` | medium | S2 → PF | `prediction`, `found`, `established`?, `field`? | none |
| `simplicity-method` | low | S2 → PF, S5 → UP, S6 → OC | `prediction`?, `found`?, `belongingAnswers`?, `consider`?, `established`? | none |
| `simplicity-class` | high | S2 → PF, S5 → UP | `prediction`?, `found`?, `belongingAnswers`?, `established`? | none |
| `simplicity-class-inner-abstractions` | low | S5 → UP | `missingName`, `details`, `belongingAnswers` | `whole`, `innerAnswers` |
| `simplicity-module` | low | S2 → PF, S5 → UP | `prediction`?, `found`?, `belongingAnswers`?, `boundary`?, `established`?, `count`? | `whole`, `predictedParts`, `choice`, `parts`, `innerAbstractionAnswers` |
| `simplicity-module-inner-abstractions` | low | S5 → UP | `missingName`, `details`, `belongingAnswers` | `madeByPath`, `nextChoice`, `innerAnswers` |
| `design-over-extraction` | low | D1 → OE | `abstractionPlace`?, `alsoAt`? | none |
| `design-scoped-parameters` | low | D2 → SP | `abstractionPlace`?, `alsoAt`? | none |
| `design-leaked-details` | low | D3 → LD | `abstractionPlace`?, `alsoAt`? | none |
| `design-entry-boundary` | low | S1 → IM, CP1 → IS, D3 → LD | `abstractionPlace`?, `alsoAt`?, `consider`? | none |
| `design-missing-boundary` | low | D4 → MB | `abstractionPlace`?, `alsoAt`?, `belongingAnswers`? | none |
| `design-type-per-variant` | low | D5 → TV | `abstractionPlace`?, `alsoAt`? | none |
| `correctness-prevention` | low | CP1 → IS, CP3 → PS, CP4 → EC, CP5 → HD, CP7 → FF | `decision`, `established`?, `alsoAt`?, `consider`? | none |
| `correctness-validate-at-the-boundary` | low | CP6 → VB | `alsoAt` | none |
| `correctness-simplicity-test-method` | low | S2 → PF, S4 → CF, S5 → UP, CD2 → TB | `prediction`?, `found`?, `belongingAnswers`?, `established`? | none |
| `correctness-test-plan` | medium | CD4 → IT, CD5 → UT, CD6 → RT, CD7 → PT | `abstractionPlace`, `entry`?, `exit`?, `outcome`?, `branches`?, `input`?, `takenBy`?, `unverified`? | `covered` |
| `performance-abstraction` | low | P2 → RR, P3 → ER, P4 → RC | `alternative` | none |
| `performance-io-paths` | low | P1 → LI, P2 → RR | `abstractionPlace`?, `alternative` | none |
| `simplicity-decision` | low | S1 → IM | `places`, `placesLeftUnopened`?, `fact`, `failure`?, `consider`? | none |
| `simplicity-comment` | low | S2 → PF, S5 → UP | `prediction`?, `found`? | none |

A field with `?` may be missing. Each finding also has `check`, `evidence`, `summary` and `confidence`, and may have `whatWouldConfirm` and `inChange`. `check` takes only the ids of the row. The other 5 agents: `screen-presence` and `screen-io` on `sonnet` and `low`, `answer-finder` on `sonnet` and `low`, `refuter` on `sonnet` and `medium`, `verifier` on `opus` and `medium`. `judges.json` in the folder of the trials holds all 25 rows with the full answer schema of each. A makes it data of the plugin, and D uses each schema as it is.

### The proof at the end

`node .claude/skills/run-eval/scripts/prove-code-review.mjs --out <new folder>` runs every row at no model cost. It fails on a difference that has no name below. **The expected side is always the stored text,** and never comes from a trial script that made the sample.

| What | Stored runs | Must be |
|---|---|---|
| each message to a judge or a screen, with each file it names | 476 of the suite, 25 on documents, 2 on a shape; the fixtures; the planted runs | 3,446 judge calls of the 503 runs, and all others, equal |
| the second look | the suite; planted for the answer finder, which the suite never asked | 604 messages equal |
| the stored answers under the new calls | the suite | no call open, and the 3 report files of 476 runs equal |
| the agent, model, effort and answer schema of each call | all | equal to `judges.json`, which is read from the workflows before they go |
| the count of calls in the cost plan, and its yes or no | the 503 runs | equal to `prepare-return.json` |
| the cache of the I/O rules: written, read, and empty again after a change of its key | planted, 3 runs in a row | the same rules, and no screen call in the second run |
| a screen that gives no answer | planted | each check that it gates runs, as today |
| `--paths`, `--scales` and `--judges` together | planted, on 3 runs | the messages of today |
| the self-check of `design` from start to end | 1 shape run, with stored answers | the results of today |
| the name of every line | all | equal |
| the decisions of a user, from both old forms | 236 shape runs | 185 confirmed, 8 changed, 1 with no lines |
| the unchanged code of `design` | 461 pairs of shape runs | 11,315, 46 and 508 |
| the small questions, asked by `review --by-failure` | 149 code runs, 12 documents | 2,091 calls and all reports equal to those of `abstraction-review` |
| **the parity check:** each row of *The skill `abstraction-review` goes* | the case of the row | passed. A row with no case fails |
| the form check and the truth checks | all | 0 false |

**Known differences, and no others:** the path of a file in a message; 13 code runs of the small questions by the rule of the name line, and 4 calls of 2 runs by the repaired name of a file; the refuter that is not asked where the proving line does not stand; the answer finder, which the runs of the suite never asked, so its call and its line in the evidence stand in no stored run; the planted runs whose names end in `REMOVED` or `REFERENCE`, which hold a change that the extract step never writes and are left out by name; the differences of the table below; and the differences that section 10 names.

The comparison of the old and the new review with made-up answers, on the patches of the evals and on planted inputs, showed these too:

| The difference | Why it stays |
|---|---|
| Where the answer finder says "proved" and quotes a line that does not stand, such as line 0 of a file, the new review asks no refuter and no verifier about it. | Today pays for these calls, ignores their rulings and prints the same report. The engine checks the quoted line first. |
| The cost plan says "workflows of the judges", where today it says "judge workflow waves". | A wave is 1 workflow that runs the judges, and the new words say so. In a large change the number is higher too, because 1 workflow of the engine takes at most 500 calls: 45 and not 26 on a change of 476 files (*ran*). The calls, the tokens and the dollars are the same. |
| Each place has 1 text in the whole run. | Today the text of 1 line can stand cut, or without its first `#`, as in the PHP attribute `#[AsCommand`, so 2 judges can see 2 texts of 1 line. The new text is the line of the source. |
| The note "file list: from the change only" is no file. | It is a sentence for the judge. Today the review takes it for the name of a file. |
| A low finding on a set is not lost with a finding that the line check drops. | Today the low finding is folded into the other one before the line check, and both are lost. The new review folds only into a finding that stands. |
| 2 or more spaces in the text of a judge become 1 space. | The engine writes each claim on 1 line with single spaces, and the words are the same. |
| A second verdict of the verifier on 1 possible finding stands in "Verdicts with no item" of the evidence. | The first verdict counts, as today: the workflow of today drops the second one and says so only in its log. |

### What cannot move without a changed message

There the message stays, and each row is a ticket for after the switch.

| What stays | Why |
|---|---|
| **`judgedOrder` in `run-facts.json`:** the ids in the order of today, each with `listedUnderAbstractionId` where the tree of today names another parent than the link | without it 94 of 476 runs number their calls in another order, 4 of 2,312 calls change and 176 reports get another sentence on the change. With the order alone it is 2 calls and 154 sentences (*ran*). It is a fact of the run, and only the choice of what is judged, the test plan and that sentence read it |
| `shownName` on 130 records | the message shows a name that the true link does not give |
| `prepare.json`, with only `mode` and `target` | the answer finder searches that file by its name |
| the old words, such as `CLASS`, also for a namespace, and `BOUNDARY_CHANGED` | the text of each judge writes them from the record |
| the made-up ids of a screened thing, such as `chain:<path>:<line>` | they stand in the file of the screen |
| no link from a folder to the system directly around it | with it 74 of 2,091 calls change |
| `created` for a method that loses its body, and 1 kind for all fields of a group | a message or a report prints it |

### The risks of doing it at once

| Risk | The earliest point where a builder sees it |
|---|---|
| **A judge whose message waits for the screen,** as 8 of the 25 checks do. No test judge did. All scripts of 1 judge must make the same message, or 1 call becomes 5 | D, first task: the prevention judge on 1 run |
| **The sample is wrong,** and C, D and E build on it | A: the texts that the trial scripts make from each run equal the stored ones |
| **The writer never made the texts and context records of `code-run/`** | B, on the 149 runs, before the folder goes |
| **No report was ever made from the new findings;** they were only written there and back | E, first task: the report of 1 run |
| **Some judges have few stored calls:** scoped parameters 2, test plan 4, validate at the boundary 4 | D, with the planted runs of each |
| **A behavior goes with its deleted test** | F lists the cases of the 97 files, and the join waits until each has a place or a reason |
| **`design` starts the 2 deleted workflows in its self-check** | F, with 1 shape run and stored answers |
| **The present review gets a fix meanwhile** | the coordinator puts it into both branches on the same day |

## 9b. The data that the packages build

These are the designs behind the packages. The numbers 10 to 14b are the names that the trials and the tickets use for them. The proofs of the trials stand in the history of git.

### 10: the places and the links

**The places** stand in the work of 10e.

- **`namePlace` is the line in which the name stands:** the first line of the thing that holds its name as a whole word, else the first that includes it. `StatedCode.mjs` takes the first that includes it, and the writer brings this rule to it. The first line of the thing is wrong for a local value, because the extract step gives it the changed lines of its method: in 579 of 636 cases the name does not stand there (*ran*, by the critic). It is wrong too for a type below a `namespace` or an annotation.
- **`places` keeps all lines of the thing,** as today, and for a local value the lines of today. So the text of a message takes the lines from `places`, and never from `namePlace`.
- **A folder, a system and a file that stands for itself** have their line in the listing `folders.txt`, which the writer makes as `FolderListing.mjs` does, with the path as `heading`. A message takes the path of a folder from there. So each place is in a source of the run, and an answer can cite a folder. The folder at the top of the repository has the name `.` and the line `folder .`, also where it is a system, and a message shows the empty path of today for it: 45 items in the stored and planted runs have that path, and none has `.` (*ran*). A removed file is no source, and the place of a removed class names it with no lines.
- **`sources`** names each file with its count of lines, and the listing. The copies and `sourceRoot` come with 14b. A path in a place is the path in the repository, with nothing before it. A source with 0 lines is named in a place with no lines, and a message shows the lines 1 to 1. A source that has the name of the listing stops the run.

**The links** stand in the work of 10g. The enclosing abstraction of a folder is the nearest folder above it. A folder directly in a system has none: the system names its folder in `places`, and `listedUnderAbstractionId` keeps the tree of today. What stands in a namespace has the file or the folder around the namespace as its enclosing abstraction. The folders between, which hold no change, become context abstractions. The enclosing abstraction of a type beside the main type of its file is the file: the abstraction of the file where it is one, and else a context abstraction for the file. In the 476 runs 455 folders and about 70 other records get another link by this than by the tree of today (*ran*). `listedUnderAbstractionId` and `shownName` keep the tree and the names of today: 486 of the 6,009 judged records have the first, and 130 the second. The first stands in `judgedOrder` of `run-facts.json`, and `null` says that the tree of today names no parent.

- **A type that carries the lines of the whole file is not the file,** so a type beside it gets a context abstraction for the file. A record of a file of functions is the file.
- **A type that the change only mentions** gets no context abstraction for its file, because nothing asks what encloses it.
- **2 declarations of 1 name in 1 file** each get a context type of their own, and the id of the second ends with `~2`.
- **A folder with no folder record above it** has no enclosing id. Where a module and a system have 1 path, the folders below are enclosed by the module, because the module is the nearest folder.
- **A namespace** is enclosed by the folder or the file around it, and a type beside the main type by the file.
- **A section of a document** has no enclosing id.

### 11: the changes

The file gets the list `changes`, in the form of section 2, with 1 change for each record that is judged. A context abstraction has none. Only a run of named files and a document run have no key `changes`; the truth check compares this with the kind of the run, so a forgotten key is a fault.

**Which runs have changes:** a run on a change of the source, from git or from a patch, and a run on a shape of the skill `design`, because the design says for each file what happens to it. A run of named files and a document run have no change, so their file has no key `changes`. The text of a message then makes the old word from the scale: `BOUNDARY_CHANGED` for a folder, `INTERNALS_CHANGED` for a system and `CREATED` for all else. This word is equal in all 79 planted runs of named files and in the 25 document runs (*ran*).

**A shape keeps its changes.** The critic read the 2 shape runs of the baseline, where everything is created. The 647 shape runs of `design` hold 22,431 classes with a changed boundary and 1,130 that moved or got a new name, and these words choose the judges (*ran*).
| Case | What the change holds | The old word that a message and the choice of the judges still need |
|---|---|---|
| renamed, moved | `renamed`, `moved`, by the status of the file. `kindByItsLines` is `moved` where nothing else in it changed | the same words |
| removed | `removed`, and no `kindByItsLines`: today that word holds the kind of the enclosing folder, which is not true of the class | `modified`, or the kind of the enclosing item where that is not `unchanged`; the lines 1 to 1 |
| only its comments changed | `internals modified` with the limit `comments`. Today it has the word `REFERENCE`, although no changed code uses it | `REFERENCE` and `commentsOnly` |
| only used by changed code | `isReferencedByTheChange: true` and no kind | `REFERENCE` |
| judged whole, and no line in it changed | `unchanged` | `INTERNALS_CHANGED` |
| a system | `modified`, because no script reads which side of it changed. Whether the system is new stands nowhere in the file, and nobody reads it | `INTERNALS_CHANGED` |
| a thing of a shape | the kind that the design gives, and no `kindByItsLines`, because a shape has no lines | `created`, `moved` for a moved or renamed one, else `modified`: equal for all 97,292 items (*ran*) |
| a method that loses its body | `boundary modified` | the same word |

- **`kindByItsLines` is a second reading of the same change,** and no kind against the base of the branch: 0 of 476 runs name a base (*ran*). It says what the changed lines show: `created` where all lines of the thing are new, `moved` where they stood elsewhere, `modified`, `unchanged`. Where the run names a base, the lines are compared with that base, and `kindBase` of the run holds its name. So a folder can be `internals modified`, because a file in it changed, and `unchanged`, because no file came or went.
- **A removed class is the only kind whose place is wrong today.** The extract step gives it the lines 1 to 1 of a file that is gone, in all 35 cases that were tried (*ran*, 2 of them in the 476 suite runs: `LoyaltyDiscount` in case-241 and `RideDuration` in case-197). Only a removed file gives a removed class; a removed method gives none (*read*).
- **The 2 marks of the changed lines are no part of the change.** They become the enrichment `signsInTheReviewedLines` in 12l. A run of named files has no change, and 25 things in the planted runs of named files have the mark `true`, such as `ProductFieldResolvers#price`. As fields of the change they had no place there, and the check CP5 was not asked (*ran*).
- **`placed test files` is no limit of the change** either. It says what the folder holds, and 3 planted runs of named files need it. It goes to `moduleAroundTheFolder` in 12j.
- **What cannot be worked out:** which field of a group is new and which one changed, by section 10. In 2,371 files and 647 shape runs every group is `created`, so its kind holds for each field, and the other case needs a planted file.
- **No stored file holds `holdsOnlyAnOpening`** (*ran*). 2 planted folders do: `app/domain` of an `orders` folder whose `index.ts` gets 1 line, and a folder of case-021. Without the limit the second one gets another judge.
- **Planted words that the extract step never writes** stay out of the proof: `REMOVED` on code with real lines in 119 files, and the marks of 10 uses that were renamed to `MOVED` or `REFERENCE`.

### 12: the enrichments about 1 abstraction

The file gets the key `enrichments`, in the form of `EnrichmentsFile`. It is no file `enrichments.json`, because a document run already has one. Each target is a record or all the fields of 1 group.

| Part | Enrichment | About | Items | Who else has it |
|---|---|---|---|---|
| 12a | `testFriction`, `outsideDeclaration`. This part brings the key `enrichments` and the 2 limits of a search | 1 record of code | `friction?` (kind, place, text); `line?` (place, text) | the test judges |
| 12b | `openConstructs`, `callsInsideCallArguments`, `functionsInsideCallArguments`: 1 walk makes all 3 | 1 method | `deepestLine` and `openConstruct` (place, text); `innerCall` (name, place) with `outerCall` (name); `function` (place, text) with `depth` (value) and `outerFunction?` (place) | nobody |
| 12c | `changedBranches` | 1 method | `branchCount` (value), `changedBranchCount` (value), `changedLine?` (place) | nobody |
| 12d | `commentsWithTheCodeBelow` | 1 record of code or the fields of a group | `comment` (place, text) with `codeBelow` (place, text), `namesOnlyAPhase?` | nobody |
| 12e | `namedDeclarations` | 1 test method | `declaration?` (name, place, text) with `readAt?` (place, text), which holds `moduleRoot?` (place) and `lineBelow?` (place, text), or with `isReadByNoProductionCode?`; `moduleRoot?` (place) | nobody |
| 12f | `reachingTests` | 1 class of code | `testedType` (name), `supertype?`, `implementation?`, `topClass?`, `test?` | nobody |
| 12g | `possiblePlacesOfTheSameDecision`, from `sameDecisionAt` and `searchScope` | 1 record or the fields of a group | `searchedLanguageFamily?` (name), `sameWords?` (kind, name) with its found places | nobody |
| 12h | the module of these places, from `homeModule`, in the same enrichment | as 12g | `moduleRoot?` (place), `hasNoModuleForm?` | nobody |
| 12i | `moduleAroundTheFolder` | 1 folder | `moduleRoot?` (place), `hasNoModuleForm?` | nobody |
| 12j | the 5 facts that choose the judge of a folder, in the same enrichment | 1 folder | `holdsOnlyPlacedTestFiles?`, `exposedDomainType?`, `importOfInOrOutCode?`, `spiImplementedInsideTheApp?`, `hiddenCrossing?` (text) | nobody |
| 12k | `loopsThroughTheMethod` | 1 method | `loop?` (kind, place, text) with `direction` (value) and `endMethod` (name, place), which holds the `hop` and `endCall` items | `loopsThatReachTheEndMethod` has the same facts, joined |
| 12l | `signsInTheReviewedLines` | 1 record of code or the fields of a group | `hiddenDependency?`, `interactionAssertion?` | nobody |
| 12m | `slice` | 1 record or the fields of a group | `section?` (name) with `line?` (text, place?) and `joinsAnotherApplication?`; `sourceFolder?` (place) | the test judges, for 1 record only |

**The rest of the words.** `topClass` (name, place) holds `step?` (name) and `entryMethod?` (name, place). `test` (kind, place) holds `step?`, `stepCount?`, `testMethod?` (name), `isChangedToo?`, `hasTheNameOfTheClass?`, `sharedWordCount` (value) and `sharedFileNameWordCount` (value). `sameWords` holds `foundPlace?` (place, text) with `moduleRoot?` and `usedAs?` (name, value), `memberCount?`, `sharedMemberCount?` (value), `usesInOtherModules?` (name) with `foundPlace?`, and `mappingsOfThe2Types?` with `typeName` (name) and `mapping?` (place, text), which holds `moduleRoot?` and `builtAt?` (place, text). `hop` (name, place, text) holds `call` (name). `endCall` (place, text) holds `column` (value), `call`, `calledMethod?` and `calledOn?` (name). `calledMethod` may be missing in both loop enrichments.

**What each empty place means.** 1 rule holds for all 14 enrichments:

| What stands there | What it means |
|---|---|
| no enrichment | nobody looked, or the script looked and threw the finds away |
| an enrichment with no items | looked for in full, and nothing found |
| the role `searchedOnlyThePatch` | only the files of the patch were read. With no find beside it: nothing in the patch, and nobody knows about the rest |
| the role `leftOut` | something was found or could be found and is not here. `name` says what, such as `places`, `top classes` or `minified files`; `value` how many, where somebody counted; `text` the words of a message of today. There is no other form of a limit, and no `value: 0` |

| Enrichment | Where it stands | Its limits |
|---|---|---|
| `testFriction` | each class of code with an enrichment `reachingTests`, and its methods | at 6 lines. The walk counts the rest, for a method from the full list and not from the cut list of its class |
| `outsideDeclaration` | each type that changed code only uses | none of its own |
| `openConstructs` and the 2 others of 12b | each method with a change of its own | none: the own lines are read in full |
| `changedBranches` | each production method with a change. It always has items, also with 0 branches | none |
| `commentsWithTheCodeBelow` | each class, method and value with lines that has a change of its own, in a language with comments. Today the list is empty also for a folder, where nobody looked, so `CommentPlacement.mjs` gives the list only to what it read | none |
| `namedDeclarations` | each test method | at 30 declarations, with no count |
| `reachingTests` | each production class that owes a test. It always has the item `testedType` | at 5 top classes, counted; minified files, counted; a name under 4 letters and the time limit, with their text of today |
| `possiblePlacesOfTheSameDecision` | where 1 of its 3 old values stands: a found place, `searchScope` or `homeModule`. A moved method was not searched and can have places by a matching key; then `searchedLanguageFamily` is missing. A test has no such enrichment, because its places were found and thrown away; a message shows it as the empty list | at 200 places and 36 lines of read values; at 6 derived values, 12 shared reads and 16 matching keys, counted, about which no script says a word today; a value that is read in more than 20 places, which is then `sameWords` with `leftOut` and no place |
| `moduleAroundTheFolder` | each folder, but in a patch only where 1 of the 5 facts holds, because nobody looks for the root there | `hasNoModuleForm` where the language has no module form. No root and no mark means: looked for and not found |
| `loopsThroughTheMethod` | each production method that has a call graph | none of its own |
| `signsInTheReviewedLines` | each thing whose lines a script read: the changed lines, or the whole file where files are named. A class that stands for its file and a key of a key tree have none. The reader gives `false` for them, as today | none |
| `slice` | each item. A removed class has no section | at 8,000 bytes: 1 `leftOut` for each section that is gone, with its name. A cut list ends today with the line `Stopped: limit 40`. It becomes `leftOut` in the line before it, and the list of files of a patch gets `searchedOnlyThePatch` |

- **5 builders give more than today,** because the file alone does not tell a full list from a cut one: `TestFrictionWalk.mjs`, `TestReachWalk.mjs`, `SameDecisionWalk.mjs` with `MatchingKeyWalk.mjs`, `CodeSlice.mjs` and `CommentPlacement.mjs`. No message shows the new counts. In the 476 runs 38 lists of top classes and 2 slices were cut with no word of it (*ran*).
- **A declaration of code says so** in 1 comment line, by the column *About*. A document or a folder never has it.
- **The names:** an enrichment and a role are named for the thing they hold. So `declarationsThatTheTestNames` is `namedDeclarations`, `testsThatReachIt` is `reachingTests`, `namedInOtherModules` is `usesInOtherModules` and `mappedBetween` is `mappingsOfThe2Types`. `sourceRoot` of a slice is `sourceFolder`, because the file has a key `sourceRoot` with another meaning: a folder such as `src/main/java`, from which a message shows the paths. Where it is missing, no such folder was found, and the paths are shown whole.
- **Why the own lines stand in the slice and in `internals`:** the slice is what a present judge is shown. It is cut to a size, it starts at the first changed line, which can be a comment above the thing, and it stands for tests, classes and folders too. `internals` of 14b is the whole body of a production method. The slice goes with its judge, in the split of that judge, and then the own lines stand 1 time.

**What today's files hold that the new form does not:**

| Leaves | Why |
|---|---|
| `rootForm` of `homeModule`, and its `reason`, which `hasNoModuleForm`, `searchedOnlyThePatch` or neither of them now says; `kind` of a named declaration; `aboveADeclaration` of a comment; `need` and `bytes` of a slice; `files` and `family` of the reaching tests, and `steps` of a top class | no script reads them after the file. no message shows them |
| `walk` of the loops, `onlyThePatch` of the reaching tests | `searchedOnlyThePatch` says it |
| 13 keys of `module`, such as `tree`, `exposed` and `references` | only the slice builder reads them, before the file |

- **A line of the slice** has 3 forms: `12: text`, `Order.java:12: text`, and a text of the script, such as a path in a list of files. The path of its own file is shown only in `references`, and in a shape run in `shapeTypeHeads`, `shapeCalledBodies`, `shapeOwnConstantValues`, `shapeConstantValues` and `shapeConstantsWithNoValue` (*ran*, on all 2,016,000 lines). The rule of the test judges has only the first of these 6. So the writer writes each line, reads it back and stops where the text differs.
- **A listed file can be cited by its path,** although its line has no place. Its citation has a place with only a `source`.
- **The 4 facts of a boundary stand in no stored file** (*ran*). They choose whether a folder with only its internals changed is judged, and each is a role of its own. Each was planted in the code graph of a stored run, and the folder is judged as today; a crossing that is published does not count (*ran*).
- **A search for tests that is not known does not arise.** The walk answers so only for test code, and no test code owes a test, so `known` is always true where there is a reach (*read*, and *ran* on 5,839 stored cases). The declaration has no role for it.

**The loops stay about the changed method.** The choice of the judges drops the methods that its filter leaves out, and joins after that. A list that is joined in the file keeps 1 changed method for each loop, so with a filter it names the wrong method or none: `OrderList#showOrders` in place of `OrderReader#readOrder` in the planted case (*ran*). The join for each end method, as `loopsThatReachTheEndMethod`, belongs to the judge of the loops.

### The truth checks of 11 and 12

They read the new file alone, and they see what no comparison of messages sees, because no message shows it. Each rule ran on 1,910 stored and planted files. The known cases are those of the 476 suite runs, and the check holds them by name.

| Rule | Known cases |
|---|---|
| C1: where the file has the key `changes`, each judged record has 1 change and a context abstraction has none. The key is missing exactly in a run of named files and in a document run | |
| C2: a changed line stands in what is created or modified | 3: `BerthPlanner#pickBerth` in case-066, `Timetable` in case-233, `RecordExportRequestMapper#mapToFormat` in case-211 |
| C3, C4: a removed record has no lines, and a limit stands at its kind and scale | |
| C5, C6: the first line of a created thing changed, and nothing in an added file is `boundary modified` | |
| C7, C10: the first line of a method changed where its boundary changed, and did not where only its internals did | 2: `forTypePair` in case-093 and case-215, a function with no name of its own |
| C8, C9: the first line of a thing that is `created` by its lines changed, and nothing in an added file is `unchanged` by them | 3: the fields that a constructor of case-352 sets |
| E1: a target is a record or exactly the fields of 1 group | |
| E2: 1 place has 1 text in the whole run, and the text of the changed file where the code graph holds it. The texts are compared without outer spaces, up to a cut, and without the sign of a comment: `//`, `#`, `*`, `--`, `/*`, `<!--` | |
| E3, E7: a changed branch stands on a changed line, and no more branches changed than there are | |
| E4: each item has a slice, each method with a change of its own and a body its `openConstructs`, and a class has `testFriction` exactly where it has `reachingTests` | |
| E5: a loop that goes down stands in its method, one that goes up does not, and a hop stands in the method | |
| E6: 1 or more own lines of a slice, of the constructs or of the branches stand in the record; a listed file stands in its folder | 8: `findOpenOrders` in case-089 and case-090, and 6 methods of `Refund` in case-353 |
| E8, E9: the tested type is the record; the friction stands in the record or in a test that reaches its class | |
| E10: the searched words are the name of the record or stand in its own lines | 7: in case-211, case-215, case-252 and case-253 |
| E11, E14: a module root is above its record, a class and its folder have 1 root, and a folder of placed test files has only changed test files | |
| E12, E13: the test holds the name of a declaration; the declaration outside holds the name of the type | |
| E15: a hidden dependency can be read from the own lines, and only test code has an interaction assertion | 1: `setUp` in case-431 |
| E16: a search in a patch says so, and no other one does | |
| E17: a comment in a judged method stands at the method, and the line below the comment of a value names the value | |

31 faults of a builder were planted in every second suite run and in the planted ones, 246 files (*ran*):

| Planted fault | Seen in |
|---|---|
| the target of an enrichment is the next record | constructs 139 of 140, calls 31 of 31, functions 47 of 47, branches 48 of 49, slices 246 of 246, tests 171 of 171, loops 27 of 27, outside declaration 1 of 1, named declarations 5 of 6, comments 21 of 23, found places 152 of 163, signs 30 of 41, module 19 of 28 |
| `created` and `boundary modified` swapped; the mark of a hidden dependency turned over; `placed test files` on every folder | 244 of 246; 239 of 244; 110 of 110 |
| up and down swapped; the 2 counts of branches swapped; `searchedOnlyThePatch` forgotten; no friction where nothing was found | 28 of 28; 11 of 11; 117 of 117; 241 of 242 |
| a line that is 1 too low: of a found place, of a loop; the own path on a line of another file | 147 of 166; 28 of 28; 173 of 186 |
| `boundary modified` and `internals modified` swapped | 33 of 246. Only a method shows it |

**What no rule sees,** so that only the comparison with today and the test of the builder can: `kindByItsLines` that copies the kind; loops that are left out where none was found, or an empty list where nobody looked; a forgotten module root, which reads as not found; a forgotten `leftOut`; the steps to a test in the wrong order; the friction of a class at its own method; the boundary and the internals of a class or a folder swapped; and a wrong target with equal content or with lines that also hold the right one, such as a class and its only method.

| Exception of the truth check | Stored cases |
|---|---|
| a method that its language declares outside the type | 5 in Go: 3 of `Timetable` in case-233, `LendTool` in case-262 and case-263 |
| a record that ends 1 line after its class, because the extract step gives the last field of a class in Python the blank line below. The link is true and the line is not | 7: `PACKED` in case-298, the 3 values of `RefundState` in case-353 and in case-354. The same happens to a nested class in Kotlin in planted code |
| a type beside the type that gives the file its name | 53, such as `GearItemSummary` in case-108 |
| lines of a type that the change only mentions, which are not compared | a type under such a type, or under the one it is named in, such as `Line.LineBuilder` under `Line` |

What the truth check cannot see: a wrong link whose lines fit, and a context type with the name of a variable, because a variable has no record of that name. Rule 2 asks the code graph, so the second case does not arise.

### 13: the enrichments about several abstractions

The 9 lists hold what a script found about several abstractions. They stand in the file with the old words and with copies of names and lines. Each one becomes an enrichment about records, and 2 smaller facts and 1 list find their true place.

**3 kinds of thing, and 1 rule to tell them apart:**

| Kind | The rule | What it is here |
|---|---|---|
| a relation | 1 line of the source shows a link between exactly 2 things | `usedIn` |
| an enrichment | a script put more than that together | the 9 lists, and `codeForms` |
| a choice of what is judged | the source does not say it | `selectionReason` of the member groups and the cuts by a number. A choice is not stored |

**What the target is, and what an item is.** What the question is about stands in the target, and it is a record: a judged one, or a context abstraction. What only stands around it, such as a caller, a stop, a neighbour or a sink, is an item with its name and its place, and has no record.

| Part | Today | The enrichment | About |
|---|---|---|---|
| 13a | `inOutOperations`. This part also brings the context abstractions of this step and 1 function for the places of the line check | `inOutOperation` | the method |
| 13b | `rebuiltValues` | `rebuiltValue` | the method and the value type |
| 13c | `variantTypes` | `typesNamedByAVariantWord` | all types of the pattern, also those with no change |
| 13d | `chainGroups` | `chainGroup` | all methods of the group. The stops are items |
| 13e | `boundaryPaths` | `pathFromTheEntry` for the kind `inner`, `pathBehindTheEntry` for the kind `entry` | the judged abstraction |
| 13f | `memberGroups` | `memberGroups` | the class |
| 13g | `parameterRelations` | `typeUsedAsAParameter` | the type |
| 13h | `coreOperations` | `coreOperation` | the type at the boundary and its methods |
| 13i | `entryBoundaries` | `entryBoundary` | the field or the endpoint |
| 13j | `usedIn` | the relation `depends`, from the method to the type, with the line of the use as its statement | 2 records |
| 13k | `codeForms` | `declaredByTheSchema` | the class in code. The type of the schema is an item |
| 13l | `abstractionsOfTheChange` | nothing: the list leaves | |

**What a list says today that is false.** The new form says it right, and a message still shows the word of today:

- **A method that did not change has the id of its class.** Where a class is judged whole, `RelationSeeds.mjs` gives `OrderStore#save` and `OrderStore#remove` both the id of `OrderStore`. Then 2 enrichments have the same name and the same target, and the writer stops (*ran*, planted; no stored file has it). So the method itself is the target, as a context abstraction, and its class is found by the enclosing link.
- **A method that nobody searched looks like a method with no caller.** `callersOutside` is 0 in both cases. The role `callersOutside` is now missing where there is none, and `leftOut` with the name `callers` says that the search stopped or did not run.
- **The word for the change of a context abstraction** stands in no record, so the message writes it: `INTERNALS_CHANGED` for a method and `UNCHANGED` for a type of a pattern.

**What the file must say, because nobody can work it out:** the walks cut these lists and most of them do not say so. The builder adds `leftOut` with a name and, where it counted, a value. 2 of these limits, the cut own lines of an entry and the cut lines of what a value is passed to, can be worked out from the lines of the record, and need none.

| Limit | At the limit in the stored runs (*ran*) |
|---|---|
| 3 sinks of a path; 3 entry methods; 2 receivers | 9 of 89; 1 of 64; 13 of 72 |
| neighbours of a core type | 3 of 15 |
| 8 start methods, 200 walked methods and the depth of a chain; operations of a type; fills and compared fields of an entry | 0 |

**What an empty place means** is the table of 12, with nothing added. No enrichment means that the thing was not looked at or was not picked. No meaning rests on the order of the ids in a target: an item says with its role and its `recordId` which target it is about, such as `method` with `start`.

**What leaves:** `selectionReason`; `id`, `family`, `readsKnown`, `readPlaces` and `called` of each operation of a parameter type, which no script reads after the walk; `kind` of a path, which the name of the enrichment says; and `abstractionIds` of an entry, which are the records whose lines cross the field or 1 of its fills.

**`abstractionsOfTheChange` leaves with no record in its place.** The list is no copy of the records: with the records in its place, 1,552 of 29,070 lines of changed files get another name or another scale (*ran*). But it is what `findNamedPlaces` gives from the code graph of the same run folder. A record for a thing that no question names would be 1 more thing to keep true. The 458 are 264 methods, 90 values and 52 classes with no record, and 52 classes that have a record with other lines. The critic counted the first 406.

**How the findings get the name of a line:**

- **In a run on code, `AbstractionsAtPlaces.mjs` asks the code graph for every file,** also in a run on a patch, which has no repository. Today it asks the graph only where there is a repository. With the list gone and that condition kept, 8,979 lines of changed files get another name, in 263 of the 267 patch runs, and merge and render show no difference (*ran*).
- **In a document run and a shape run it takes the judged records with lines.** The `mode` says which run it is, and never the code graph: a shape run can stand in a folder that still holds the graph of an earlier run (*ran*, planted).
- **The application roots stand in the facts of the run as `applicationRoots`,** written by `plan`. The name of a type in a schema holds its application, so without them a target that is gone at the merge changes 219 names in 9 runs (*ran*, by the critic).
- **The facts of the run also hold the hash of the code graph.** Where `extract` ran again and `plan` did not, `results` stops and says to run `plan`. This is not tried.
- **Its proof is a comparison of names, and not the reports.** The name and the scale of every line of every file of a run, by the class of today with the list and by the new class without it, are equal: 2,344 suite, planted and fixture runs and 15 more planted ones on code, the 2 shape and 25 document runs, and the 647 shape runs of `design`. In the runs that read a repository they are equal also with a target that is gone (*ran*). The command of the proof runs it.

**The context abstractions of 13** are only those that a target names: 149 in 62 of 476 runs, 125 methods and 24 classes (*ran*). 32 of them are also in what 14b-2 adds, and 117 are not (*ran*). So 1 file writes both, `ContextAbstractions.mjs` beside the writer, with 1 rule for the id, `context:<source>:<full name>`. It gives the record that is there, and makes 1 only where there is none. 10g uses it too.

**The truth check of 13** reads the enrichments alone. It ran on 442 stored and planted files with 0 false cases (*ran*).

| Rule | A planted fault that it sees (*ran*) |
|---|---|
| R1: each id of a target is a record | |
| R2: the items of a chain group and of a pattern name exactly the records of the target | the next record as the target: 770 of 770, by R2, R3 and R4 together |
| R3: an item with a `recordId` stands in the lines of that record | |
| R4: the own lines of an enrichment stand in its target, and the value type of `rebuiltValue` is the second one | a line that is 1 too low: 438 of 439 in the other lists, but 36 of 106 in `memberGroups` and `typesNamedByAVariantWord` |
| R5: who calls a method of a chain group is a method or a stop of it | |
| R6: 1 place has 1 text in the whole run | a line that is 1 too low in a chain group: 178 of 482 |
| R7: the text of an item stands in its source at its line, compared without spaces and up to a cut | a line that is 1 too low: in all 298 enrichments of the suite runs, with 0 false cases. This rule needs the source, so it runs beside the code graph, and after 14b on the copies of the sources |

It does not see a wrong side of an in/out method, a forgotten `leftOut`, or a wrong caller that stands in the group.

### 14: the calls and the findings

Today `prepare.json` copies 24 fields of each judged item, and `merge.json` copies its names again. In the new form a call names its target, and what a judge or a script found is a `Finding`.

**The files of a run:**

| File | What it holds |
|---|---|
| `abstractions.json` | exactly the 7 keys of section 1 |
| `enrichments.json` | only enrichments. The changed lines of the files become `changedLinesOfTheFiles`, about the run |
| `run-facts.json` | the facts of the run, with the closed list of keys below |

**The keys of `run-facts.json`.** The form check stops on any other key.

| Key | Written by | What it holds | Missing where |
|---|---|---|---|
| `mode`, `modeReason`, `target` | `extract`; in a shape run `plan` | as today | never |
| `counts`, `excluded`, `notParsed`, `leftOutFiles` | the same | as today | `leftOutFiles`: nothing was left out |
| `changedLinesOfTheKindBase`, `wholeFiles` | the same | the changed lines against the base of the branch, and the files judged whole | the run names none |
| `dependencies` | the same | for the I/O screen and the key of its cache | never |
| `publicChangeKinds` | the same | the kinds of the files and folders, with the base that the run names, for the findings and the report | never |
| `codeGraphHash`, `applicationRoots` | `plan` | the names of the lines in the findings | a document or a shape run |
| `documents`, `constantsWithNoValue`, `constantsNotRead` | `plan` | as today | a run on code |
| `isAskedByFailure` | `extract` | `true` | the default review |
| `filter` | `plan` | `paths`, `scales`, `judges` | never; empty lists where there is no filter |
| `judgedOrder` | `plan` | the ids in the order of today, with `listedUnderAbstractionId` | a review by failure |
| `fieldGroups` | `plan` | the ids of the fields of each group | there is no group |
| `judgeCalls` | `plan` | each planned call, in the form below | a review by failure |
| `notAnswered`, `leftOutByThePaths`, `testBodiesLeftOut` | `plan` | what the choice left out, for `## Limits` | nothing was left out |
| `ioRuleKey`, `ioCachedRules` | `plan` | the key of the cache, and the rules that it gave | a review by failure |

**1 function numbers the judge calls.** `numberTheJudgeCalls` takes the calls in the order of `judgedOrder`, first those of 1 abstraction, then the test plans, the I/O paths, the design relations, the entries and the paths, and gives each the id of today, such as `U12`. A step reads its number from `given.runFacts.judgeCalls`, by its judge and its target. A writes the function, and D fills the choice before it.

**What a call holds:** `{ id, judgeType, target: { ids }, checkIds, enrichment? }`. `enrichment` names the 1 that a judge of a list reads, because 1 judge, leaked details, reads 3 of them. The judge, the enrichment and the target together are different for each call: 0 equal ones in 28,723 calls of 1,906 stored and planted runs and in 46,663 calls of 647 shape runs (*ran*). For that, the target of a pattern must name all its types: with only the changed ones, 1 planted run has 2 equal calls (*ran*).

| Call | Its target |
|---|---|
| of 1 abstraction or of the fields of a group | the item |
| of a list of 13 | the target of the enrichment |
| of the entries of 1 type | up to 6 fields or endpoints |
| of a test plan | the classes that owe a test |
| of the I/O paths | the changed methods and the end method |

The number of a part of a test plan, and which part of the entries of a type it is, are worked out from the calls beside it.

**The paid answers of an unfinished review of an earlier version are not taken over.** `next` stops and says to start the review again. A run of 0.80.2, the last deployed version, cannot be continued today either. The stored answers of the suite are put under the new calls by a tool of `run-eval`, which never ships.

**`prepare.json` stays with `mode` and `target` alone,** each on a line of its own with 1 space before it, because the agent that finds an answer searches that file for `^ "(mode|target)"`. No comparison of scripts sees this reader. It is the 1 exception to "nothing 2 times", a test compares both places, and it ends with that agent.

**What a user has on disk.** No decision is lost because a folder is old, and none is applied to code that it cannot confirm. A decision with no lines fingerprint, such as with a missing file, stays decided also when the code changes, and 1 line in the output and in the report names it.

| On disk | What reads it | What happens |
|---|---|---|
| a run folder with paid answers, of any earlier version | `next`, `results` | they stop before they write or ask anything, and say to start the review again |
| a self-check, an input run | `results` | `PlannedItems.mjs` gives the items of an old `prepare.json` as they stand. The lines fingerprint is made as today |
| a decided review | `SettledFindings.mjs` | `decided-review.json` keeps its form and its `linesFingerprint` |
| an earlier shape run | the scripts of `design` | the same, through `PlannedItems.mjs`. All 647 stored ones have a `prepare.json` with its items |
| a self-check, an input run, a decided review or a shape run in the form with `children` of 0.80.2 | the same | the copy in `prepare.json` has no `children`. The tree is read by the 1 walk in `LinesFingerprint.mjs`, which reads `innerAbstractions` and `children` and does not stop on a retired key. 10c brought it |

2 files know an old form, and nothing else does: `PlannedItems.mjs` the items of an old `prepare.json`, and the 1 walk in `LinesFingerprint.mjs` the 2 old trees. No fingerprint of lines changes.

**The proof on real decisions:** 236 of the 647 stored shape runs have a decided review, and all of them have the form with `children`. They hold 194 decisions with a lines fingerprint. The landed code of 10c reads the real folders and confirms 185, says of 8 that the code changed and finds no lines for 1 (*ran*). With `prepare.json` alone 67 are confirmed, and with a walk over `innerAbstractions` alone 89, so a builder who drops the walk loses 118 decisions. Package E must give 185, 8 and 1 again. 1,022 more decisions have no lines fingerprint. For them no code change can be seen, and the line that names them in the report stays.

**`JudgedUnchangedCode.mjs` must compare something else.** Its list saves no call. It names the code that an earlier shape run judged as it stands now and kept nothing on, and the render step then moves a finding on that code to the items to consider. **So a wrong entry hides a finding, and a missing entry only shows one again. Where the comparison cannot tell, the code counts as changed.** Today it compares the text of the whole copied item, with each key and the order of the keys, so after the update it would find no entry at all.

It compares what the judge reads instead:

- the file that the message names and each file beside it that this one names, such as the list of places, with all its pages;
- the ids of the checks;
- without the id of the item, the path of the run folder, and the line number of a place, which stands at the start of a line, alone or after a path. A number of the code is never taken out: `{orders:3}` and `{orders:9}` are different;
- in the line `Changed lines` the numbers are taken out and their count stays, so other changed lines count as a change where their number differs.

On 461 pairs of shape runs that follow each other (*ran*):

| Unchanged by | Items |
|---|---|
| the rule of today and the new one | 11,315 |
| only the rule of today: 44 have another count of changed lines, and 2 a list of lines before a value | 46, which count as changed now |
| only the new one, where only the split of the slice into sections differs and the judge reads the same text | 508 |

A second file is opened and compared: 131 items name one, 14 of them are unchanged, and 7 count as changed only by it. An item whose second file is missing counts as changed. The path that names the second file is no text of the judge, because a run folder can be moved. A change of an agent, a model or an effort is not seen, as today. The other 2 conditions of today stay: the same class or folder in the shape model, and no result on the item.

**`Finding` and `CheckTarget` hold all judges,** the 3 test judges, the 7 shipped checks and the judges of today. 4,140 findings of 22 judges and of the script in 1,112 stored runs were written as a `Finding`, and the old ones were made again from it (*ran*). All fields that were compared are equal but the name of a group of 2 values in 3 findings. **This proves that a finding has a place for each text of a judge, and not that the old fields can be made without the old item:** the trial took the scale, the track, the kind, the names, the lines and the mark of a test from the old item, and it did not compare `callers`, `callerApplications`, `fills`, `application` and `declaredBySchema`. 14.6 must prove both. The trial kept 2 things beside the finding that the real reader must work out: the scale of the 37 findings that are reported at a place with no judged record, from the target or the code graph, and in `alsoAt` the application and the quoted line of a place, from its path and its source.

| Today | In `Finding` |
|---|---|
| `check` | `checkId` |
| `summary`, `consider` | `claim`; for a question to the user `claim` is the question and `claimWhenProved` the sentence |
| `prediction`, `found`, `missingName`, `boundary`, `fact`, `failure`, `established`, `decision`, `alternative`, `input` | `lines`, each with its name |
| `quotes`, `evidence` | `citations` |
| `file`, `line`, `displayName`, `scale` | `reportedAt`, with the `recordId` where there is a record |
| `details`, `places`, `branches`, `field`, `belongingAnswers`, `placesLeftUnopened`, `linesNotInTheCode` | `judgeAnswer` |
| `ownLines`, `isTest`, `kind`, `track`, `relation`, `callers`, `callerApplications`, `fills`, `application`, `declaredBySchema` | nowhere: the record, the call or the enrichment has them |
| `alsoAt` | **the 1 new field, `alsoAt?: ReportedPlace[]`:** the places that the report prints beside the finding. 220 findings of 11 judges have it, so it is no field of 1 judge. A place can repeat a citation or the own place: of 292 places 266 are a citation of the same finding, 58 are its own place, and 25 stand nowhere else (*ran*, by the critic) |

`CheckTarget` needs no field. The other places are no part of the target, because many of them have no record and nobody was asked about them. The keys that a judge returned by mistake, 39 in all, such as `decision_note`, stay in `judgeAnswer`, and no script reads them.

**A result of the script** is a finding with no `judgeAnswer`. It has `scriptCheck`, the name of the script check, which says the judge that it stands in for. Where the project turned the check off, the mark `leftOutByTheProject` holds the project rule and its words, 13 times in the stored and planted runs. So the 4 keys `settled…` and the 5 other kinds have 1 form.

**The truth check of 14:** each id of a target is a record; the target of a call that names an enrichment is the target of 1 such enrichment; no 2 calls are equal; each citation has the text of its place, by rule E2; the facts of the run count what the lists hold; `mode` and `target` are equal in both files.

### 14b: what the engine needs in the records

`code-run/` works out facts for the small questions that the present judges do not need. The writer takes this work over, and `code-run/` goes. `review --by-failure` on code then opens the same file as the code review.

**1 file serves both.** The trial put what `code-run/` works out into the records of the file and gave this file to the real engine (*ran*):

| Comparison | Result |
|---|---|
| with the records in the choice of `code-run/`: the 149 stored code runs whose run folder of the code review is stored, with the stored answers: the calls of all stages, the results and the report, from the file and from `code-run/` | 2,091 calls and 447 files, all equal |
| the same with the changes and the 12,983 enrichments of the file in the run folder, and with the own paths and lines of its records | all equal |
| the 476 suite runs, for which no answer is stored: the plan and the calls of stage 1 | 4,855 pairs and 14,883 calls, all equal |
| the readers of today on the same file, 476 runs and 6,009 items | every word equal |
| 16 facts taken away, 1 at a time, on 30 runs | each one changes calls or results, so the comparison sees each |

**How near the 2 are:** of the records that the engine asks about on 159 suite runs, 2,032 of 2,059 stand in the file already. `code-run/` adds about as many context abstractions as there are judged ones, most of them steps of a method.

| Part | What the writer adds | From | Its proof |
|---|---|---|---|
| 14b-1 | **The texts of each production record that the engine is given,** judged or context: `sourceWord`, `visiblePart`, `internals`, `furtherStatements`, `mention: not as a part`, also for a namespace, and `body.availability: must be opened` for a folder, a type and a method whose body stands in the source. A method with no body does not have it: without the mark on 54 such methods all 149 code runs are equal (*ran*). Where 10f wrote `not given`, the source does not hold the body, and the writer never writes over it | `StatedCode.mjs`, `OwnDeclaration.mjs`, `CodeText.mjs` | each fact equal to that of `code-run/`, for each record that both have |
| 14b-2 | **The context around it:** the types, methods and values that enclose it or stand beside it, also the members that the code graph lacks, such as the values of an enum. An added record has the id of the record around it, its kind and its first line | `CodeTree.mjs`, `TypeMembers.mjs`, and `CodeNode.mjs`, which all the others import. First the repair of the name of a file | the same records in the same order |
| 14b-3 | **The steps of each judged method,** as context abstractions with no scale | `MethodSteps.mjs`, and `CallChain.mjs`, which it imports | the same |
| 14b-4 | **The relation `depends`:** a method of the same file that calls a judged method, with the lines around the call | `CallersInTheFile.mjs`, and from `CodeInput.mjs` the rule which callers are shown | equal relations |
| 14b-5 | **The relation `calls` with `surroundingBlocks`,** made from `loopsThroughTheMethod`, and the called operation as a context abstraction | `CallsInLoops.mjs` | equal relations from the file alone, as in all 125 stored runs with loops: 61 code runs and 64 suite runs |
| 14b-6 | **The lines that decide,** from the enrichments of 13, with the method around each | `DecidingLines.mjs`, and from `CodeInput.mjs` the rules which deciders are added and that a decider keeps its enclosing record only where that is shown | equal decisions |
| 14b-7 | **The engine opens the file.** A code run by failure reads it with the rules below, and the check of a file that a person gives keeps its own rule that a change needs a statement. The command also makes the coverage report, with 1 reason for each rule that left a record out, and lists each text that failed | `CodeRunStep.mjs`, `CodeRunAbstractions.mjs` lose their last reader. and go with the folder | the calls, results and reports of all stored code runs, equal to those from `code-run/` |

**The copies of the sources come back here,** with `sourceRoot` and the folder `source/` of the run folder, because the engine is their first reader. Each of these faults of a copy needs a rule:

- A file name or a path that is too long stops the run with `ENAMETOOLONG` and a raw stack.
- A link in the run folder leads a write into the tree under review.
- Whole files outside the change are copied, such as an `application.yml` that holds a password.
- A file of mode 600 is copied as a file of mode 644.
- After a second extract on the same run folder, the old copies stay.
- The file names `sourceRoot` although no copy exists, such as in a run folder inside a tree of code.

- The name line: the file takes the first line that holds the name as a whole word, else the first that includes it. `code-run/` takes the first line that includes it. With the rule of the file 13 of the 149 code runs get another line, and their calls, `report.md` and `results.json` change (*ran*).
- The namespace: the file takes an exported, declared or inline namespace and a Rust module as a namespace. `code-run/` takes only a head that starts with `namespace` or `package`.

**The order:** 14b-2 comes first, because the texts of a type are made from the records inside it: 307 of 1,892 judged records with `furtherStatements` hold the text of a record that only 14b-2 brings (*ran*, by the critic). Then come 14b-1, 14b-3, 14b-5, 14b-6, 14b-4 and 14b-7.

**The loops of 14b-5:** the line of the loop around a call is read from `loopsThroughTheMethod` before the loops are joined, where each loop stands with its own end calls. Then the loops are joined for each end method, as `IoPaths.mjs` does it. This gives the order of today in all 125 runs. With no join 1 of them, case-015, has another order, and with a join first 98 of them lose relations (*ran*). The relation starts at the first judged method on the way.

**With a filter by path,** the writer makes the relation `calls` only from the loops of the methods that the filter keeps, as `plan` does for the judges, and the file of the run names the filter. A relation that is written once for the whole change and cut later is not enough, because it stands for several ways to 1 call and holds only the shortest one. 4 rules were tried on 3 planted cases and on 153 filters by 1 file on the stored runs (*ran*):

| Rule | The 3 planted cases | The 153 filters |
|---|---|---|
| cut by `fromId` | loses the call where a loop in `NightRun#shipOpenOrders` calls `OrderShipping#shipOrder`, which calls `StockReader#readStock`, and the filter is `src/stock` | equal |
| keep what the loop of a kept method reaches | keeps too much: `OrderList#showOrders` and `CartList#showCarts` both reach `StockReader#readStock`, and with the filter `src/orders` it asks about both | equal |
| the same loop, the same end call and the same first judged method | loses the call where `OrderList#showOrders` reaches `StockReader#readStock` in 1 loop directly and in another one through `PriceList#findPrice`, and the filter is `src/prices` | equal |
| made from the loops of the kept methods | equal, because it is the way of today | equal |

The stored filters cannot tell the rules apart, so a test holds the 3 planted cases.

The code moves from `abstraction-review/scripts/extract/code-run/` to `RS/review/prepare/abstractions/statements/`, and the folder `code-run/` is deleted.

**The choice and the order of the records come from facts of the file alone.** The first trial took the records and their order from the list that `code-run/` made. So its equal calls proved the texts and the relations, and did not test which records the engine is given. The second trial takes neither from there (*ran*). **What it proves is the choice, and not the records:** 2,434 of the 4,931 records, the texts and the enclosing links of these runs still come from `code-run/`. 14b-1 to 14b-3 must prove them, each by a comparison of its facts with those of `code-run/`.

| Comparison, with the records and their order from the file alone | Result |
|---|---|
| the 149 stored code runs, with the stored answers: the records, their scope, their order, the calls of all stages, the results and the report | 2,091 calls and 447 files, all equal |
| the same 149 runs with the real command `plan`, because a replay with the stored plan never asks about a record that is there and should not be | 2,127 pairs and 6,227 calls of stage 1, all equal (*ran*, by the critic) |
| the 476 suite runs, after the prepare step ran again with no filter by judge: the plan and the calls of stage 1 of the same new runs | 4,940 pairs and 14,968 calls, all equal |
| the same 149 runs with the form that needs no rule for a system, a namespace and a type that the file only names | 2,091 calls and all reports equal. 31 `results.json` have 76 rows more, each for a system or a namespace with the state `not asked` |
| the same form on the 476 suite runs | 116 runs hold such a record, and all their calls are equal. For the 360 others the file is the one of the row above |
| the reader of today on that form, 1,895 suite, shape, document and planted runs with 24,822 items | each word of each item equal |

**The filter by judge** hid the loops of the suite: 57 of the 64 runs with loops gave `code-run/` none. Without it they have 204 relations in place of 23.

**What the file says, so that no rule is needed:**

| The fact | Who writes it | How |
|---|---|---|
| a folder directly in a system has no link to it. This is a known difference and no fact of the source, and the link comes after the switch | 10g | it has no `enclosingAbstractionId`. The system names its folder in `places`, and `judgedOrder` keeps the tree of today. With the link, 74 of 2,091 calls change |
| a namespace is no class | 10d, 10g, 14b-1 | the record has no `scale`, because the ladder has no rung for it, and `mention: not as a part`, because a file is not made of its namespace. Without the second one 5 of the 8 suite runs with a namespace get other calls, which the 149 code runs do not show (*ran*). What stands in it has the file or the folder as its enclosing abstraction. A message shows `CLASS` for it |
| a type that the file only names | 10g | the context abstraction stays as it is. No list of a message shows it, because nothing encloses it: 71 calls of the 4 suite runs with such a record or with a type that is only used are equal |
| the folder at the top | 10e | the name `.` |
| the file that is its only type | nobody | the extract step already makes 1 record for both. No rule is needed: it would hold in 0 of 2,017 stored and planted runs |
| the order | 10g, 14b-2 | the order of the list is the order of the tree: in a folder by path, in a type by the line of the name, in a method its steps first and then its values. What 14b-5 and 14b-6 add stands last |

**The runs that seemed to need a rule for the file and its only type** have a wrong name in `code-run/`: `CodeTree.mjs` cuts the name of a class at its last point, also that of a file. So `SaddleOrderPage.cshtml` is called `cshtml` there, in 4 of 149 runs. With the name repaired on both sides all of them are equal. Package B repairs it, and this changes 4 calls of 2 runs.

**What stays a rule:** 3 choices of what is asked about, each by 1 fact of the record. None of them converts anything. They belong only to a code run by failure, and go to the checks that need them when the judges are split.

| Rule | The fact it reads | Why the file cannot say it |
|---|---|---|
| test code is not given to the engine | `applicationRole.testRole` | it is judged today, and the test checks need it |
| what the change removes is not given | `kind` of its change | it is judged today, and no source holds it |
| what is only used, or changed only in its comments, is context | `isReferencedByTheChange`, the limit `comments` | it is judged today, by its own judges |

**These rules run first, and then the check of the lines reads what is left.** The other way round, the check refuses a removed class and all that it encloses. A change with no statement is a fault only in a file that a person gives.

**The engine must accept 2 things more:** in `TextsOnTheSides.mjs` and `TextsThatNameIt.mjs` a text also belongs to a record where it stands at its `namePlace`. A record of code has all its lines in `places`, and these 2 files look for 1 equal place. Without it 3 calls of 1 run in 13 change. With it all 149 code runs are equal, and the 12 document runs give the files that they give today (*ran*). And the declarations of steps 12 and 13 join the list in `SourceEnrichments.mjs`.

**The size** grows by 31% over the 476 runs, from 24.8 to 32.6 MB (*ran*).

**What the trials do not prove:** the parts 14b-1 to 14b-6 one by one, because both trials joined the texts of `code-run/` as 1 piece; a whole run with a filter by path, because no stored run has one and only the relations were filtered, on the level of the function: a patch gives no loops across files, so the main session runs the 3 cases from a fixture with git; stage 2 and later on the suite, because no answer is stored for it; and the check of the lines on each text, which leaves a record out where its text does not stand in the source. No text failed in these runs.

### The move of the engine

`review` never points to `abstraction-review`, so the engine moves first, in package A, in 1 commit, because the folders import each other. After the move `review` holds 2 classes with the name `EnclosingAbstractions`. The one that writes the links of the code review becomes `EnclosingIds`.

| From `abstraction-review` | To `review` |
|---|---|
| `scripts/ask`, `check-result`, `checks`, `results`, `abstractions` | the folder of the same name under `RS/` |
| `scripts/render` | `RS/report/` |
| `scripts/extract/document`, `scripts/extract/AbstractionsWithTheirCoverage.mjs` | `RS/document/abstractions/` |
| `analyse-abstractions/`, with every folder and file name as it is | `review/analyse-abstractions/` |
| `abstraction-model.md`, which 2 texts of `review` name by its path | `review/abstraction-model.md` |

- **Between the join and the delete** the skill `abstraction-review` is only a `SKILL.md` that says to follow `../review/by-failure.md`. It has no script, no check file and no reference. What it did before is compared from the present branch, where it stands whole.
- **The command line** `runAbstractionReview.mjs` goes with it, and its reading of options moves to `RS/cli/`.
- **How the engine finds the question agents:** `SHIPPED_AGENTS_FOLDER` goes. The engine looks through the agents of the plugin and takes the 1 file with the name of the question, as it does today for an agent that a step names. So no path in `review` names `abstraction-review`. The files and the types of the agents stay as they are, because a new name is a change of an agent.
- **The cache of the I/O rules:** `IoRuleCache.mjs` hashes the whole folder `RS/checks/`. It then names the 5 files that it rests on, `CheckCatalog`, `CheckText`, `CheckWords`, `DesignRelationKinds` and `JudgeType`, so a change of the engine does not empty the cache of a user. The move itself empties it 1 time.
- **4 file names stand on both sides** in other folders: `CostPlan`, `Evidence`, `NameWords` and `TypeMembers`. None stands 2 times in 1 folder, so nothing is renamed.
- **What changes:** 150 files move, and 306 import lines change in 114 files of the plugin and of `run-eval` (*ran*). The tests and checks under `run-checklist` and each text that names a moved folder change with them, such as the maintainer settings, `agent-bodies.md`, `README.md`, the vocabulary and `grade-document.mjs`.
- **Its proof:** in the trial with all of the points above but the texts, the engine gave the same calls and reports on the 12 document runs and the 308 code runs, 17,058 files, and prepare, merge and render of the 476 suite runs were equal (*ran*). No paid run is needed.

### The trials that a builder can use

They stand in `.workspace/pass-trials/`, which git ignores, and are no code of the plugin. Each path below starts there. A builder reads them and copies nothing into a shipped file without its test. They go when the pass has landed.

| Folder and file | What it is |
|---|---|
| `design-steps-11-12/form6/`, `form11.mjs`, `form12.mjs`, `declarations.mjs` | the forms of steps 10 to 12, there and back |
| `design-steps-11-12/plant/`, `shop/`, `shop2/`, `edge/` and `files.mjs` | the planted inputs, and the 1 function that lists every stored and planted file |
| `design-steps-11-12/round3/truth.mjs`, run by `round3/truth-run.mjs suite 1` | the truth checks of steps 11 and 12 |
| `design-steps-13-14/form13.mjs`, `lists-in-file.mjs`, `check13.mjs`, `truth13.mjs` | 13: its form, the reader, the comparison and the truth check |
| `design-steps-13-14/new6/` | the plugin with 9 to 13 and the calls of 14 behind readers, which are no pattern for the pass. `preparedFile.mjs` holds the form of `prepare.json`, and `AbstractionsAtPlaces.mjs` the names of 13l |
| `design-steps-13-14/lines13l.mjs`, `decided-landed.mjs`, `unchanged3.mjs`, `findings.mjs` | the proofs of 13l, 14.2, unchanged code and 14.6 |
| `design-steps-13-14/b14/`: `rules14.mjs`, `compare14.mjs`, `engine-rules.mjs`, `suite-nofilter2.mjs`, `filter-cases.mjs`, `filter6.mjs`, `loops2.mjs`, `ep/` | 14b: the choice and the order of the records, the replays, the suite with no filter by judge, the 3 cases of a filter by path, the loops, and the engine with the repaired name of a file |

| `critic-pass/checks/` and `trial.mjs` | the prevention judge as 5 scripts |
| `judges.json` | the agents with model, effort, checks and answer schema |

- **What the trials write** goes to `/var/tmp/design-steps-13-14/`, `/var/tmp/design-steps-11-12/` and `/var/tmp/pass-trials-out/`, because a run folder may not stand inside a git tree. These folders can be cleaned at any time. Set `TMPDIR` to a folder that exists.
- **`nofilter-all` is gone, and only B needs it,** for `loops2.mjs` and the filters. `node suite-nofilter.mjs all 1 0` in `design-steps-13-14/b14/` makes it again at no model cost.
- **209 of the 476 suite runs read their repository from `/var/tmp/p2/story-10-20/eval-r811/fixtures`,** because their code graph names that path. Without the folder they give no records and no error. Where it was cleaned, it comes back from `packed-var-tmp/p2.tar.zst` in the stored evidence. The command of the proof checks first that it is there, and stops where it is not.
- **They read the old form.** Only the stored runs, and not a run that a later version writes, can be their input.

### The skill `abstraction-review` goes

It went on 2026-12-29 on the yes of the user, by D524 (aaa), after the test and before the review by laminar. A user who still names it gets the review by failure of the skill `review`. The rows below say what `review` must have for it. F writes the parity check, and it runs from the command of the proof. A test in the table stands today under `run-checklist/tests/abstraction-review/` and moves to the new commands. *Pair* means that 1 check file runs in both skills, with equal calls and an equal report.

| What `review` must have | The case that shows it |
|---|---|
| **Functions:** a document, a text with and without a name, an abstractions file, code from a range, from files and from a patch | the 12 document runs and the 149 code runs; `abstractions-file-step`, `front-matter`, and 1 new pair for a text |
| `--checks` by id and by marker, `--under` | `part-of-the-source-to-review`, `plain-interface` |
| `--checks-folder`, with own declarations of enrichments | `check-folder`, `enrichments-of-a-checks-folder` |
| `--only` with `--answers`, for 1 step alone | `plain-interface` |
| narrowings of a project, decided findings, the coverage and `found.md` | `project-narrowings`, `results`, `coverage-report`, `found-text` |
| the cost, the approval, a stage in several workflows, a run that goes on in a new session | `cost-plan`, `stage-of-several-workflows`, `open-stage` |
| **Slots of a run:** `prepare` with `createEnrichments`, `answerQuestions`, `refute`, `verify`, `ownSection` | `preparation-of-the-run`, `second-look`, `slots` |
| **Slots of a failure:** `search`, `decideByModel` | `slots`, `free-question-tree` |
| **Step types:** a small question with `sees` and `answer`; a present judge with `agent` and `answerSchema`; `writeMessage`; `writeFile`; `batch`; a target of several ids; a step about inner parts | `stage-calls`, `given-files-and-batches`, `listed-targets`, `check-folder` |
| **New step types of package A:** a check with no step, a step with more files, a screen with no answer | 1 new test each. The old skill has none of them |
| **Forms of a tree:** a chain, a branch by `when`, a join by `after`, a join by `afterAnyOf`, `elseFromAnAnswer`, `asksWithoutAnAnswerBefore`, any depth | `free-question-tree`, as a pair |
| **Joins of results:** by keeper, by citation, `joinsTheEntryOf` | `finding-join`, `report-entries`, `check-folder` |

The names of the tests were matched to the rows by their words and were not all read (*read*, in part). So F first reads each case against its row, and writes the case that is missing.

| Of the skill | Where it goes |
|---|---|
| `abstraction-model.md`; the parts of `reference.md` on the files of a run, `findings.json`, decided findings and narrowings | `review/abstraction-model.md`; `review/reference.md` |
| `SKILL.md` | its steps are in `review/by-failure.md`, and the file goes |
| the question agents under `agents/abstraction-review/`, and the workflow `abstraction-review-ask.js` | they stay with their names in this pass, because the name of an agent stands in its calls. A new name is a ticket |
| the eval cases under `evals/abstraction-review/` | they stay and run `review --by-failure`. Its `trigger-cases.json` now expects the skill `review` |
| the skill `abstraction-guide` | it stays. It names `review`, by failure, where it names `abstraction-review`, also in the label *not asked by the review* and in `checks-of-the-review.md` |
| the manifests, `README.md`, the maintainer skills, settings and tests that name the skill | F changes each one. Records of the past keep the name |

**The 7 scripts of `design`** that package F changes, because they read `prepare.json` or what `checkDesign.mjs` takes from `abstractions.json`: `carryShapeDecisions.mjs`, `checkDesign.mjs`, `round/RunFolder.mjs`, `round/JudgedUnchangedCode.mjs`, `plan/PlanFolder.mjs`, `check/RenamesWithoutFinding.mjs`, `check/TriedNames.mjs`. The first 5 open the file or test that it is there; the last 2 work on classes that `checkDesign.mjs` reads from it. Many more read `displayName` from a report or a design model, and stay.

## 10. Known differences and open points

- **1 known difference in the calls:** in the larger set of 3,689 stored document runs, 137,540 of 137,543 calls are equal (*measured*). The other 3 are calls of 1 document, in 3 runs, where 2 texts stand on 1 line and change their order. The rule that puts the abstraction first stays, because the other order that was tried moves 99 calls. The bar for landing is 0 differences in the calls, hashes, reports and `findings.json` of the 12 document runs and the 308 code runs of story 1.5, and the trial showed no different call there. The order of the list in `results.json` may differ in the runs that the point on the place of a decision names below, and the list is equal as a set.
- **The order of a tie** can differ where 1 record has 2 or more findings of 1 check with no keeper and another one whose keeper is only a name. In 20,000 random joins this and the next case were the only differences, 55 and 53 times (*measured*).
- **1 planted case of the join differs,** and no stored run holds it: a chain of findings that a fourth finding closes. Today the second finding counts as the first member, and here the first one does. So the sentence, the lines and the record of the joined finding can differ, and not only its order.
- **A finding moves only to a judged record.** Today it can stand at a record that is only context, narrowed or removed. No stored run holds this.
- **A decision of the project closes only the findings it names.** Today a second finding of the same check and record with the same sentence is closed with it, although no decision covers it.
- **A step-alone run of the former form cannot be continued,** because its answers belong to a plan of the former form.
- **The approval of a plan covers the text of the first calls only for the checks of a folder that a person names.** The shipped checks keep the plan hash they have today. So an update of the plugin between the plan and the approval can change a message of a shipped check, and nothing stops it. Once a stage is open, each open call is compared, so a change stops there.
- **Today the refuter is asked also about a question whose proving line does not stand,** and a `combine` can come out of that call. The engine checks the quoted line first, so it does not ask. The comparison of the results lists these cases with their number.
- **The fold of 2 judges that runs after the verdicts of today** is no part of the engine yet. The comparison of the results lists these groups with their number. Part B decides where it goes.
- **A finding that comes from a rejected covered path** has no confidence and no `whatWouldConfirm`. Today it has both.
- **A slot stands in the hash of its calls,** so 2 slots with 1 agent and 1 equal message never read the answer of each other. No stored run fills a slot of the engine.
- **The number of calls of the second look in a plan** is an upper bound only where no check gives more than 1 finding or covered path on 1 target. The plan says so.
- **What the comparison of the judges proves** is the writing and the sending of a message. Which targets are asked, their order, their numbers and their checks come from the stored run, so the proof at the end must show these.
- **The place of a decision in the list** in a document can change where it stands on 1 line with an abstraction. This holds in 5 of the 12 document runs, where only the order in `results.json` differs, and the converter back to version 4 gives the new order. In a random run the order in `findings.json` can differ too, with the same set and the same report.
- **A hand-written file out of the order of its lines** can give other calls. The 2 lists cannot say how a person mixed abstractions and rules, so the other decisions of a message can stand in another order, and of 2 equal texts on 1 line the other one can stay. A person who needs the old order writes the rule as an abstraction with a title.
- **A row and its rule on 1 line of a document:** the texts inside show the name of the row before the line, because the row comes first now. No stored run shows it; 2 of 519 random document runs did.
- **The headers of a further row:** each statement of a rule keeps the headers of its own row, where the first form copied those of the first row. So `run-007` of the 12 document runs differs from its baseline in the read abstractions, and its calls are equal.
- **A rule on the line of a heading that has no abstraction** marks no name as a heading any more, because a plain decision has no name.
- **4 things change for a file that a person writes.** `decider` is gone. A relation `owns` gives the same name to the questions, but its owner must be an abstraction, and its text also stands among the texts of its heading. Where a decision has 2 stated owners, nobody can say any more which one decides, so a question asks: this is a real loss. In a source of code, the abstraction around the line now counts as the one that decides, where a question asked before. A rule that is listed before a thing on the same line now comes after it, so a citation can name the other one; to keep the order, write the rule as an abstraction with a title.
- **A stated owner of a rule** now counts among the possible deciders of other rules. No script writes such a relation.
- **Version 5 is not released,** so it takes these changes without a new number. The text that tells a person how to change a file of version 4 names the decisions, the statements and the new shapes too.
- **The start of an id has no meaning any more,** so the check that a prefix of a project starts with `design` or `document` goes.
- **A screen with no answer,** open for the move. Today every check that the screen gates then runs. In this engine a step with no answer blocks the next one. The key `asksWithoutAnAnswerBefore` lets the judge be asked all the same, but a check that finds nothing is then `not judged`, because the answer of the screen is missing. Package A lets such a check count as judged, as today.
- **A call that is given a file** names the full path of its run folder, so its answer is reused only in that folder. The present messages do the same.
- **2 folds of the present report** are not in the join of this engine: 2 checks on 1 line, and the same details from 2 judges. They run behind the join, in the findings of the code review.
- **1 thing that is screened 2 times,** as itself and as an operation with the same ids, needs 2 messages, because 1 hash means 1 call. None of the 467 stored things does (*measured*).
- **A section of a document** has no `boundaryRank` in its record. The message shows `INTERNAL` for a missing rank in a document run and `UNKNOWN` in every other run, until its judge is split.
- **The root above the applications** of a repository has the scale `system` in the code graph and never stands in a file: every root in the 476 stored files is a module or an application (*ran*). So a record with the scale `system` is always 1 deployable service. A later step that must write that root gives it no scale. The option for the scales keeps the word `application`, and `--scales system` matches nothing, as today.
- **7 context types** stand in the 503 stored files (*ran*): `OrderStatus` with its lines, and `QuoteNotice` and `StayQuote`, 6 times, where the file only uses the type.
- **The changed lines against the base of the branch** stand in `run-facts.json`.
- **The lines of a slice as items** make the slices 2.4 times as large in the 2,371 stored and planted files, and 2.0 times in the 647 shape runs (*ran*, without spaces). The earlier figure, about half as large again, was too low. A line without a place cannot be cited, so the form stays. In the largest stored shape run the enrichments take 3.5 MB, and to read and check them takes 0.2 seconds (*ran*).
- **6 values of 1 case stand 2 times in `code-run/`:** in case-353 the values of `RefundState` stand under their own type and under `Refund` beside it. The trial keeps both, so the calls are equal. After 14b the second one can go, as a change of its own that moves calls.
- **The kind of 1 field in a group** is the kind of the group, and so are the 2 signs in its lines. Where `Order` gets a new field and changes another one, both fields say `boundary modified` (*ran*, planted). The extract step knows each field and writes only the group. The switch lets it write each field; until then the truth check lists these groups.
- **The kind by its lines of a method that loses its body** is `created` today, beside the kind `boundary modified` (*ran*, planted). The report prints it, so it stays. To repair it changes a report, so it waits until after the switch.
- **The classes in class diagrams** of the 12 documents have no scale. To give them one moves 12 calls, so it waits for a measured change.
- **71 classes stand in the wrong place** in the tree of today, such as a second type of a file under the first one. In the new form 53 of them are listed by the truth check as a type beside the type that gives the file its name, and 17 stand in the record of their file, which is true. `shownName` covers it in a message, and `judgedOrder` in the order. To set the tree right changes the order of items, so it waits until after the switch, and `listedUnderAbstractionId` goes with it.
- **A rule in a cell of a limit column** stands in `limits` and as a decision. To remove 1 of the 2 changes what a question reads, so both stay.
- **A file of version 4 that a person gives** is refused.
