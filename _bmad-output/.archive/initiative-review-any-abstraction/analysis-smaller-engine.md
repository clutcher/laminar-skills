---
title: "Analysis: a smaller, scripted engine for the review of any abstraction"
type: analysis
author: bmad-agent-analyst
status: draft
created: 2026-12-18
updated: 2026-12-18
sources: [docs/records/decisions.md, _bmad-output/.archive/initiative-review-any-abstraction/analysis-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, plugins/laminar/skills/abstraction-review/, plugins/laminar/agents/abstraction-review/, plugins/laminar/agents/review/, plugins/laminar/skills/review/scripts/, plugins/laminar/evals/abstraction-review/]
---

# Analysis: a smaller, scripted engine for the review of any abstraction

## Table of Contents

- Summary
- Calls made with no person present
- The evidence this analysis rests on
- 1. The abstraction record
- 2. Extraction
- 3. The list of types
- 4. Haiku judges of 1 fast question
- 5. The output and the later fix step
- 6. Phase 1: keep, slim or drop
- 7. The draft rulings D498, D499 and D500
- Risks and unknowns

## Summary

The smaller engine is worth building, and most of it already stands in phase 1. The change is in 3 places. First, a script decides every fact it can check: the structure of a document, every field of code, the type of each abstraction, the match of a judge, the counts and relations; an LLM only reads meaning, and every span it returns is checked word for word. Second, each judge asks the detection question of the book on 1 abstraction per call, on Haiku at low effort, and returns 1 result with a why and a place, in a fixed form. Third, the refuter and the verifier go, and noise is held low by what the script sends to a judge, by the closed form of the answer and by script checks of the answer, with no vote. The record is 1 form with 2 layers: the fields of `generic-abstraction`, which every abstraction has, and the fields of a code type, which the code review's extractor already computes. Relations, such as calls, reads, writes and later data flow, stand in their own list, so a new relation adds no field to the record. The output keeps a row for every judged pair of abstraction and check, pass included, so a later fix step can decide between a rename and a split and then ask the same questions again on the changed tree, as the book asks: "The detection questions serve both diagnosis and verification, because the same questions that find the original failure also detect any new failure the fix introduces." D498 and D499 hold with small changes, and D500 should be split and made explicit about the refuter and the verifier. Every claim below is tagged as evidence, or as `[ASSUMPTION: ...]` where it is a guess.

## Calls made with no person present

- No facilitation template of BMad fits a design analysis inside a committed initiative, so this document uses its own sections, 1 per question of the brief, as the earlier analysis of this initiative did.
- Every example is put in a shop domain.
- The answers stay proposals: the rulings belong to a decider or the maintainer, by `.claude/rules/decider.md`, and this file changes no ruling, ticket or code.
- No test, eval or run was started, so every cost or noise figure for the new engine is an estimate from the measured figures named below.
- The brief says "structured, not in the body" for the place where a judge declares its types; this analysis reads that as the direction of the maintainer and weighs it against D470.

## The evidence this analysis rests on

- The 2 shape trials of the earlier analysis: extraction decided almost everything, trial 1 kept 5 findings and trial 2 kept 44, about 7 of the 44 judged names the operator invented, and the verifier rejected 6 and lowered 7 of 51 possible findings in trial 2 (`analysis-review-any-abstraction.md`, section 1).
- The Haiku speed recheck of 2026-10-10 (`.workspace/reports/2026-10-10-haiku55-speed-recheck.md`): at the same effort word Haiku wrote 2.5 to 3.3 times the output tokens of Sonnet, mostly thinking, so each call was about 1.3 times slower; the quality check was equal, 14 of 16 checks for both; 2 effort levels more made Haiku slower and worse, 11 of 16. The report also says the CLI prices for Haiku "look very low", so its dollar figures need care.
- The phase-1 code: 4,135 lines of scripts under `plugins/laminar/skills/abstraction-review/scripts/`, 9 agent bodies of about 13,000 words under `plugins/laminar/agents/abstraction-review/`, 3 workflows, 13 eval cases with held-out parts and per-judge case files, and the builder log `.workspace/plans/2026-12-17-phase-1-review-notes.md`.
- The code review: 25 checks in `plugins/laminar/skills/review/scripts/checks/CheckCatalog.mjs`, 18 judge bodies of about 1,900 to 5,600 words, and a deterministic code extractor of about 42,000 lines under `plugins/laminar/skills/review/scripts/code/`, with scales from variable to system and 9 relation kinds (calls, imports, extends, implements, uses type, reads field, writes field, depends on, uses literal).
- The detection questions of the book, which are already 1 question per failure: "Does my prediction from the name match what happens inside?", "Does each operation belong to what the name describes?", "Does the decision I am changing live in any other place?" and "Does this code group into recognizable steps, or does every line demand equal attention?"

## 1. The abstraction record

### Options

- A. Keep the phase-1 item: 1 flat form with 15 kinds, users stored on the item, and every check reading the same fields.
- B. 1 record form with 2 layers: the generic fields that every type has, plus the fields of its type; relations in their own list; facts that a script computes in their own map.
- C. 1 separate form per type with no shared core.

### Evidence

- The book puts the same question to any named whole: "This principle applies to any named whole and not only to code, because parts and details exist wherever something has an inside." So 1 core of name, boundary, contents, parent and children serves every type, and the 5 generic checks of phase 1 read only that core (record lines `Needs all` and `Needs any` of PF1, UP1, CF1, IM1 and IM2).
- The code checks read far more than the core. The list below gives every check of today's code review, with the judge that holds it today and the fields it needs. Several checks judge a group or a path, not 1 abstraction, and each such group is computed by a script today.
- Option C repeats the core in every form, so the generic judges cannot read code records, and the migration test of OKR-12 needs exactly that.
- The phase-1 item stores `users` on the item and derives `uses` and `writers` from them. A new relation, such as data flow, would then need a new field on every item. A separate list of relations, as the code graph has in `graph/relations/Relation.mjs`, takes a new relation as a new value.

### The fields of `generic-abstraction`

- `id`: the tree and the name path, by the id rule of phase 1, which stays stable when 1 document is read twice.
- `type`: 1 value of the list of section 3.
- `name` and `namePlace`.
- `parentId` and `childIds` in the order of the source; siblings are derived from the parent and never stored.
- `boundary`: what the source states the abstraction promises, exposes or is for, with its place.
- `contents`: what it holds or does, with its place, or `partialContents` where the source states only a change.
- `limits`: each limit the source states, by D427.
- `change` and `changeText`, by AD-6.
- `places`: every place that states it.
- `sourceWord`: the word the source uses for it, such as endpoint or table, only where that word stands in its lines. This replaces the phase-1 field `kindWord`, because kind word is a book word with another meaning: the word at the end of a name that says what kind of value it holds, such as days or rate.
- `facts`: values a script computed, each under a fixed key, such as `nestingDepth` or `memberGroups`; a judge reads a fact as given and never computes it again.

The relations stand in a list beside the records: `{ type, from, to, place }`, where `type` is `contains`, `calls`, `reads`, `writes`, `depends`, `imports`, `extends`, `implements` or `uses-type` today, and `flows-to` later for data flow. A script derives from this list every input that phase 1 derives from `users`: users, uses, writers, call sites, the chain of calls and the path from an entry to a sink.

### The fields of each code type

| Type | Fields beyond the generic ones |
|---|---|
| `variable` | its form (field, parameter, local, constant or configuration key), its declared type, its value where it has one, the lines that use it |
| `method` | its signature with the types of the parameters and the result, its visibility, its body lines, its comments with the line below each, and the facts nesting depth, open constructs, phase marks and roles such as entry or end of I/O |
| `test-method` | the class under test with its declaration lines, the called bodies, the declarations its body names, the reading lines of production code, the test friction lines |
| `class` | its declared members with their types and visibility, its member groups, the heads of the types its fields name, its frameworks, the test friction lines, and for a schema type the same name on other types |
| `module` | its path from the source root, its boundary rank, its module root and declared boundary, its file list |
| `application` | its build file, its modules, its entry boundaries, its boundary groups and the tests that link each boundary |
| `system` | its applications and the stores they share, for the later epic of system-scale rules (D426) |

### Every check of today's code review and the fields it needs

| Check | Today's judge | Type | Fields it needs |
|---|---|---|---|
| S1 Incomplete Mental Model | decision, entry boundary | any type | name, contents, the places that hold the same decision, which a script finds |
| S2 Prediction Failure | method, class, module, variable, comment | any type | name, parent name, boundary, contents |
| S4 Compression Failure | method, test method | `method`, `test-method`, and `generic-abstraction` for documents | contents as steps, the fact phase marks |
| S5 Unnamed Part Failure | method, class, module, comment | any type with children | parent name and boundary, each child with its name and boundary |
| S6 Open Construct Overload | method | `method` | the facts nesting depth, deepest line and open construct lines |
| D1 Over-Extraction | over-extraction | `method` | the chain of calls 3 steps down and the callers outside the chain, from the relations |
| D2 Scoped Parameters | scoped parameters | `class` | its members, the operations that take it and the members each reads, from the relations |
| D3 Leaked Details | leaked details, entry boundary | `method`, `class` | the core folder from the imports, the own output taken back, the types of the signature |
| D4 Missing Boundary | missing boundary | `class` | the fact member groups, the fields each method reads and writes |
| D5 Type per Variant | type per variant | `module` | the classes whose names differ by 1 variant word, their members, the lines that name them together |
| CP1 Exclude Illegal States | prevention, entry boundary | `class`, `variable`, `method` | the types of the fields, the limits, the literals in use |
| CP3 Protect the State | prevention | `class`, `method` | the writes of fields, the called bodies |
| CP4 Remove Edge Cases | prevention | `method` | the calling methods, the values returned |
| CP5 Remove Hidden Dependencies | prevention | `method`, `class` | the fact hidden dependency |
| CP6 Validate at the Boundary | validate at the boundary | `method` | the path of calls from each entry method, from the relations |
| CP7 Fail Fast | prevention | `method` | the called bodies, the lines that handle a failure |
| CD2 Test Behavior | test method | `test-method` | the class under test, the called bodies, the reading lines |
| CD4 to CD7, the test plan | test plan | `application` | the boundaries that changed, the branch counts, the tests that link each boundary |
| P1 Looped I/O | I/O paths | `method` | the reaching calls and the loops around them, from the relations and the facts |
| P2 to P4, waste inside 1 abstraction | performance abstraction | `method`, `class` | contents, and the facts that the screen answers today, such as calls outside the process |

The comment judge reads the comments of 1 abstraction, which become a field of `method` and `class` rather than a type, because a comment has no name of its own.

### Recommendation

Option B: 1 record form with the generic fields, the fields of its type and a map of script facts, beside 1 list of typed relations. A group check, such as D1, D5, CP6 or P1, stays a judge on 1 named abstraction, the first method of the chain, the module or the end method, with the group in its facts, so every judged unit has a name and every result lands on a record.

## 2. Extraction

### Options

- A. Phase 1 as written: a script outline, then a Sonnet extractor reads every batch of 200 lines and returns every named part with its kind, parent, users and limits.
- B. A script reads all the structure it can, and an LLM reads only the parts the script could not resolve, returns only spans of lines, and every span is checked.
- C. Script only, with no LLM, and named parts in prose are left out.

### Evidence

- For code, the code review's extractor is already deterministic: it reads the source with language strategies and no model, and writes abstractions with their scale, members, measures and relations. The phase-1 way in from a code run, `scripts/extract/code-run/CodeRunItems.mjs`, already converts its output, though only classes and production methods and with no relations.
- For a markdown document, phase 1 already reads by script the front matter, the headings, the list items, the table rows, the fenced blocks and the paragraphs (`StatedParts.mjs`, `DocumentOutline.mjs`), and checks every returned text word for word (`StatedTextMatch.mjs`, `ItemsCheck.mjs`). Coverage is derived by script from the places of the kept items (D501).
- The trials show what an LLM in extraction costs: trial 1 dropped endpoints, tables, flows and rules, and trial 2 invented about 20 names of which about 7 led to kept findings. Both errors come from the LLM part, and both are caught only where a script checks the result.
- Option C loses the parts that a document names only in a sentence, such as a rule in prose, and D427 needs those rules as their own items.

### What a script extracts deterministically

- Code: every field of every code type in section 1, and every relation, from the code review's extractor.
- A document: the document tree, with the title, each heading as a `generic-abstraction` whose name is the heading, whose contents are its lines and whose children are its subheadings; a list item or a table row whose form names a part, such as a lead in bold or in a code span, or the first cell of a row under a header row, as a `generic-abstraction` with the rest of the line as its boundary; a fenced block in a language a small parser reads, such as SQL, GraphQL or a code language, as code types; the places of all of them; ids, children, siblings and coverage.
- The type of every record, so the type is never an LLM choice.

### What is left to an LLM

- A named part that only a sentence states, such as "the stock reservation job releases unpaid reservations after 30 minutes".
- The stated parent of such a part where the structure does not give it.
- A relation that only a sentence states, such as "the checkout service writes the order table".
- A business rule, with its owner only where its lines name the owner (D427).

### How to keep the LLM part small and checked

- The LLM gets only the residual parts: the paragraphs and rows the script could not resolve, never the whole batch.
- It returns spans only: a line and a quote for the name, the boundary, the contents, the parent and each relation, and never an id, a type or a word of its own.
- A script keeps a span only where its quote stands in its line, so an invented name gives no record (OKR-3).
- A script reports every stated part as entered or left out with a reason, before any judge runs (OKR-4).
- Extraction gets its own eval at no judge cost: each eval document lists its expected records by name and place, and a run reads the share found and the share invented. Today extraction is graded only through the findings, so a miss of the extractor and a miss of a judge look the same.

### Recommendation

Option B. Code goes through the code review's extractor with no LLM. A document goes through the script reading of phase 1, widened to give the records of headings, named rows and parsed blocks, and a Haiku extractor answers only the residual parts with checked spans, measured by its own extraction eval.

## 3. The list of types

### Options for the values

- A. Keep the 15 kinds of phase 1, renamed to types.
- B. Only the types whose records carry different fields: `generic-abstraction`, `variable`, `method`, `test-method`, `class`, `module`, `application`, and later `system` and a data-flow value.
- C. Types by the scale of the book alone: variable, method, class, module, system.

### Evidence

- No phase-1 judge reads the kind: every record line says `Kinds: any`, so the 15 kinds change no match, and the kind is the 1 field that only the extractor chooses with no check behind it.
- The glossary of the book, in its entry scale, defines scale as a ladder from variable through method, class and module to system. The code review already uses that ladder and adds application.
- A test method carries fields that no other method carries, the class under test and the reading lines, and its checks, CD2 and the test-plan checks, never judge a production method, so it needs its own value. Option C has no place for it.
- The phase-1 value `type` collides with the new field name `type`, and with the vocabulary rows type word and Type per Variant.

### The new name of today's value `type`

- `class`: the scale word of the book, which the code review's class judge already reads as "whatever the language calls it", a schema type of an API included.
- `data-type`: a new word, nearer to a schema in a document, but it needs a vocabulary row and has no root in the book.
- Recommendation: `class`, and a schema in a document becomes `class` only where a script parses it; a table named only in prose stays a `generic-abstraction` with `sourceWord` table.

### Where a judge declares its types

- In the frontmatter of the judge file, as `types: [generic-abstraction]`, beside `check:` and `needs:`. A strict YAML parser reads it, a script reads it with no parser of body lines, and 1 edit of the file still changes both the record and the text, which is the reason of D470.
- D470 put the record in the body because the commit gate hashes only 4 fields of the frontmatter. That gate is part of the maintainer setup, so it can hash the whole frontmatter of a judge file; this is a change of D470, which a decider or the maintainer rules.
- A sidecar file of JSON beside each judge also works, but it splits 1 check into 2 files, which D470 set out to avoid.

### Matching by script

A judge reaches a record where its `types` holds `generic-abstraction` or the type of the record, where the record gives every input in `needs`, where its facts pass the minimum parts, and where no narrowing of the project leaves it out. A judge that lists `generic-abstraction` reads only the generic fields, and a judge that reads a field of a type must list that type, so a script can check every judge file for it at no cost. The phase-1 `JudgeMatch.mjs` already does all of this with `kinds` and the value `any`, and needs only the rename.

### Recommendation

Option B, with `class` for today's `type`, the declaration in the frontmatter, and the match of phase 1 renamed.

## 4. Haiku judges of 1 fast question

### Options

- A. Phase 1 as written: bodies of about 1,300 to 1,650 words, a numbered procedure, up to 20 leaf items per call, Sonnet, and a refuter and verifier after.
- B. 1 detection question of the book on 1 abstraction per call, a short body, Haiku at low effort, a closed answer, and script checks after, with no refuter, verifier or vote.
- C. Option B with a vote of 3 Haiku calls per question.

### Evidence

- The book describes the fast path as recognition with no effort: "The fast path activates when recognition succeeds and predictions are confirmed, which means compression happens automatically without effort." The detection questions put that recognition into words, so each is a question a reader answers at a glance.
- The Haiku recheck shows that effort is the lever that hurts: at more effort Haiku thought longer, ran slower and kept fewer checks. Low effort and a short output form are therefore part of the design, not a saving.
- The architecture's cost model shows that a shorter body barely lowers the cost of a call, because the body sits in the cached prompt; it lowers variance (D335). The cost lever is the model: about $0.0136 a Sonnet judge call against about $0.0007 on Haiku, by estimate.
- Up to 20 items in 1 call asks a judge to hold 20 comparisons at once, which is no fast question; D496 already had to take the rule items out of that grouping.
- The maintainer rules out a vote as "a band-aid", and the reason of D501 is that a vote hides a noisy judge instead of fixing it.
- The verifier changed 13 of 51 possible findings in trial 2, so dropping it removes a filter that worked; the new design must replace that filter with something a script can check.

### The shape of 1 fast question

- 1 call judges 1 check on 1 abstraction.
- The message is a short text that a script writes in a fixed order: the question of the book, the name, the name of the parent, the boundary, the contents as numbered lines, and only the inputs the check declares.
- The body holds the question, 2 or 3 sentences of the book on what fails, 2 to 4 short anchors in a shop domain, 1 that fails and 1 to 3 that the book calls simple, and the output form. It holds no procedure of steps. `[ASSUMPTION: about 300 to 500 words is enough; the first A/B reads it.]`
- The answer is JSON with a fixed form: the evidence slots of the check first, then `result`, then `why` and `places`.

### How the design keeps noise low with no refuter, verifier or vote

- The script sends a judge only what its question needs, so the judge has nothing else to judge.
- A minimum gate stands in the script: no call where the inputs are missing, and the minimum parts of D492 for Compression Failure.
- The answer is closed: `fail`, `pass` or `cannot-judge`, where `cannot-judge` is the outlet for an abstraction whose source states too little, such as a service named with no contents; it counts as no finding, so a forced guess does not become a finding.
- A `fail` must quote its lines, and the script drops a fail whose quote does not stand in the lines the call printed, as the phase-1 merge already does (`PlaceChecks.mjs`).
- The script drops a fail whose why names a word that the source does not hold, which is the check of invented names of OKR-3.
- The evidence slots come before the result, so the answer rests on the evidence it wrote: for Prediction Failure the prediction from the name, then what the source states, then the result. The book gives the reason for the order: "the brain fills in what it expected to see".
- The anchors hold the simple forms the book names, such as a short name under a parent that names the purpose, because "The outer name gives context to the inner one", so the most common false finding meets its counterexample in the body.
- Where a fact is a count or a relation, the script decides it and the judge never does: open construct depth, 2 or more writers of 1 part, names that differ by 1 variant word, a loop that reaches I/O.
- A judge that stays noisy on the eval gets its body fixed by a per-case A/B, or moves to a larger model by its own file, as D498 says; it never gets a second call.

### What each judge receives

| Check | It receives | It does not receive |
|---|---|---|
| PF1, Prediction Failure | name, name of the parent, boundary, contents or partial contents | siblings, call sites |
| UP1, Unnamed Part Failure | name and boundary of the parent, the name above the parent, each child with its name and its 1-line boundary, or the statements of a parent with no child | the contents of each child |
| CF1, Compression Failure | name, the contents as numbered steps | parent, siblings |
| IM1, 1 decision in several places | 1 pair: the decision and 1 other place a script found by shared names, with the question whether both state the same decision | the whole decision index at once |
| IM2, 2 or more writers of 1 part | the part and its writers, which a script found from the relations, with the question whether the source states that the writers go through 1 owner | anything beyond the writers |

Call sites are not an input of a generic judge; they stay in the record for a code type and for the later fix step. Siblings reach a judge only as the children of the parent in UP1, because D426 judges the level inside 1 parent. For Prediction Failure, a second form is worth 1 A/B: 1 call writes the prediction from the name alone, and a second call compares it with the contents, so the prediction cannot read the contents first. `[ASSUMPTION: it lowers the flips of PF1 at about twice the calls of PF1, which on Haiku is a small sum.]`

### What the eval measures

- Per judge, on the raw results with no verify stage: the planted failures kept (OKR-1), the fails on simple forms (OKR-2), the fails on invented names (OKR-3).
- The stability of each item across 3 runs: the share of items whose result changes between runs. This replaces the vote: it measures the noise that a vote would hide.
- The share of `cannot-judge`, because a judge that answers `cannot-judge` on a planted failure misses it with no noise.
- The output tokens and seconds per call, because the Haiku recheck found the thinking of Haiku to be the cost of time.
- The cost per planted failure kept (OKR-6), with a new baseline, because the verify stage is gone.
- The extraction eval of section 2, apart from the judges.

### Recommendation

Option B, on Haiku at low effort, with the noise held by the script before and after each call and measured as the flip rate of each item, and with no refuter, verifier or vote.

## 5. The output and the later fix step

### Options

- A. Phase 1: possible findings only, with claim, prediction, found, places and confidence, merged and verified, then a findings file of kept findings.
- B. 1 result row for every pair of abstraction and check that a judge answered, pass and `cannot-judge` included, with fixed evidence slots per check, beside the records file of the same run.

### Evidence

- A fix needs more than the failure. The book says the boundary name decides the fix: "In both principles, the stopping criterion comes from the boundary name, not from an arbitrary size threshold." It also warns that a rename can hide the failure: "Renaming the boundary without fixing the grouping only hides this signal, leaving callers to trust a name the code cannot deliver."
- A fix can make a new failure: "An extraction that fixes an unnamed part failure can leave the same decision duplicated in dozens of places, which trades an understanding problem for an incomplete mental model." So the fix step must ask the same questions again on the changed abstraction and its neighbours, and it needs the results of the neighbours from before the change to compare.
- The phase-1 UP1 judge stops at the first child that is a detail. A fix step that chooses between a rename and a split needs the answer for every child.
- A self-stated `confidence` from Haiku is not evidence; the script checks of section 4 are.

### The result row

- `abstractionId`, `abstractionType`, `name`.
- `checkId` and `failure`.
- `result`: `fail`, `pass` or `cannot-judge`.
- `why`: 1 sentence of at most 25 words, with no fix in it, by D427.
- `places`: each with its source, first line, last line and quoted text.
- `evidence`: the slots of the check, such as `prediction` and `found` for PF1, and for UP1 each child with `part` or `detail` and what it serves, as the source states it.
- `judge`: the judge file, a hash of its body, the model and the effort, so a row is tied to the judge that wrote it.
- `dropped`: where a script check dropped a fail, the reason, so the eval can count it.

### What the later fix step needs from it

An example in a shop domain: a class `OrderService` with the public methods `placeOrder`, `cancelOrder`, `calculateShippingCost` and `renderInvoicePdf`. UP1 answers each child: `placeOrder` and `cancelOrder` are parts of the order, `calculateShippingCost` is a detail that serves shipping and `renderInvoicePdf` a detail that serves the invoice. PF1 passes on each method. The fix step reads these rows and chooses:

- Rename the methods, where PF1 fails on a method and UP1 passes on the class.
- Rename the class, where every child serves 1 purpose that the class name does not name.
- Split, where most children are parts and a group of details serves a purpose of its own, which gives the name of the new abstraction, such as shipping.
- Both, where a split leaves a group whose name must change.

Then it asks the same questions on the changed tree, which needs from the run: the stable ids of D273, the relations of each record (parent, siblings in the folder, children, callers), and the rows of those neighbours from before the change. In the example, a folder `orders/` beside an existing `shipping/` module turns the split into a question of Incomplete Mental Model: does shipping cost now live in 2 places? The fix step itself is later, because the `design` skill may be redesigned; this output only has to carry what it reads.

### Recommendation

Option B: 1 row per judged pair in 1 results file beside the records and relations of the same run, with a report rendered from the fail rows, every child answered in UP1, and no fix field.

## 6. Phase 1: keep, slim or drop

| Area | Verdict | What changes |
|---|---|---|
| Items (`items/`, `item-model.md`) | Slim | Keep the id rule, the word-for-word check, the places, the change marks and the derived inputs. Replace the 15 kinds with the types, rename `kindWord` to `sourceWord`, and move `users` into the list of relations. |
| Extract, document (`extract/document/`, extractor agent, extract workflow) | Slim | Keep the outline, the stated parts, the batches and the coverage report. Widen the script to give the records of headings, named rows and parsed blocks. Cut the extractor body to the residual parts, returned as checked spans, on Haiku. |
| Extract, code (`extract/code-run/`) | Keep | Write every code type and every relation from the code review's extractor, not only classes and methods. |
| Extract, items file (`extract/items-file/`) | Keep | Read the new form. |
| Check records (`checks/CheckRecords.mjs`) | Slim | Read `check`, `types` and `needs` from the frontmatter, and drop the parser of record lines in the body. |
| Plan (`plan/`) | Slim | Keep the match, the narrowings, the judge files and the cost plan. Match on `types` with `generic-abstraction`, 1 abstraction per call, and drop the leaf grouping, so D496 is no longer needed. Copy the Haiku row of prices. |
| Judges | Slim | Keep PF1, UP1, CF1, IM1 and IM2, rewritten to the shape of section 4, on Haiku at low effort. Drop WM1. |
| Workflows | Slim | Keep the judge workflow and the extract workflow as thin layers. Drop the verify workflow. |
| Merge (`merge/`) | Slim | Keep the place checks, the quote checks, the folds and the decided findings. Add the check of invented words. Drop the files for the refuter and the verifier. |
| Refuter and verifier | Drop | Drop both agents, their workflow, their files and their ruled-sentence rows, for this engine only; the code review keeps its own. |
| Render (`render/`) | Slim | Render from the result rows, with no verdicts, and write the results file of section 5. |
| CLI (`cli/`, `runAbstractionReview.mjs`) | Slim | Keep the commands up to `save-judge`. Drop `save-verify`, and join `merge` and `render` into 1 command where nothing runs between them. |
| Skills (`SKILL.md`, `reference.md`) | Slim | Drop the verify step and its text; keep the cost check before the judges. |
| Guide (`abstraction-guide`) | Slim | Drop the section on Working Memory Overload, and build its questions from the same judge questions. |
| Evals | Keep and slim | Keep the 13 cases, the held-out parts and the plan outside software. Drop the lines of WM1. Grade the raw results with no verify stage, add the flip rate and the extraction eval, and turn the Sonnet and Haiku arms of the case files into wording arms on Haiku. |
| Vocabulary | Slim | Rename the rows of kind to type, with abstraction type as the row word because type already names a code type; add `generic-abstraction`, result, why and cannot-judge; retire the rows of the generic refuter and verifier, of WM1 and of the leaf grouping. |

## 7. The draft rulings D498, D499 and D500

### D498: hold, with 4 changes

- Hold the core: Haiku at low effort for every agent of this engine, 1 fast question per judge, a short body, and a larger model only where its own measure fails. The Haiku recheck supports low effort, because more effort made Haiku slower and worse.
- Change the list of agents: 5 judges and the extractor, since WM1 goes by D499 and the refuter and the verifier go by section 4.
- Say that the extractor is no fast question: its measure is the coverage report and the extraction eval, not the expected lines of a judge.
- Say that each judge takes 1 abstraction per call.
- Say that OKR-9 and the Sonnet arms of the case files no longer apply, so the PRD and the architecture change with this ruling.

### D499: hold, with a narrower why

- Hold the drop for this engine. The book gives the reason in 1 sentence: "What counts as one item or many depends on whether compression succeeds, which varies with experience." A text does not show what a reader compresses, so a count of items from a text gives findings no one can verify.
- Narrow the why so it does not close a later check of a code type: the book says that "parameters are dependencies, which do not compress into a group the way a recognized pattern does", so a count of the dependencies of a method can be read from code. The code review keeps its own rules, as D499 already says, and a later check on `method` stays possible.

### D500: change, and split in 2

- Hold the word type in every file of the engine, the value `generic-abstraction` for every type, no value `any`, and a closed list that grows by a new value.
- Add that today's value `type` becomes `class`, and that abstraction type is the word of the vocabulary row, because type alone already names a code type in the rows type word and Type per Variant.
- Add where a judge declares its types, in the frontmatter, and that this changes D470.
- Write the second half as its own ruling: the engine has no refuter and no verifier, and no vote stands in their place; the script checks of section 4 and the flip rate of the eval hold the noise. Today the title says "no vote stands in for the refuter and verifier", which a reader can take as the refuter and the verifier staying, so it fails the test of 2 readings.
- Name the rulings this replaces for this engine: D436 and AD-10, the verifier on Opus of D471, the verifier column of D135 for this engine, and the grade after the verify stage of D265 for these judges.

## Risks and unknowns

- Precision with no verifier (high). The verifier changed 13 of 51 possible findings in trial 2, and nothing has measured how a short Haiku judge does without it. The test is OKR-2 on the raw results: where a judge keeps a fail on a simple form after 1 fix of its body, it moves to a larger model by its own file, and no second call is added.
- A Haiku extractor (high). Extraction decided almost everything in the trials. Checked spans stop invention, but a dropped part only shows in the coverage report; the extraction eval measures it before any judge eval.
- The thinking of Haiku (medium). The recheck measured long thinking at the same effort word on long bodies; short bodies at low effort were not measured. `[ASSUMPTION: a short body and a closed output form keep the output small.]`
- IM1 by pairs (medium). The pairs come from shared names, so a decision stated in other words is missed. That is a miss and not noise, and the eval shows it.
- The cost figures for Haiku (medium). The CLI prices for Haiku looked low in the recheck, so every dollar figure for Haiku needs a measured run.
- The change of D470 (low). The commit gate is maintainer setup, and a frontmatter that the gate does not hash would let a record change pass the wording test.
