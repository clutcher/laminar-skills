---
title: "Architecture: review any abstraction by the simplicity rules of the book"
template: arch-spine
status: draft
created: 2026-12-10
updated: 2026-12-16
author: bmad-agent-architect
sources: [_bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/analysis-review-any-abstraction.md, docs/records/decisions.md, plugins/laminar/skills/review/, plugins/laminar/workflows/review-judge.js, plugins/laminar/workflows/review-verify.js, plugins/laminar/agents/review/]
---

# Architecture: review any abstraction by the simplicity rules of the book

## Table of Contents

- [Context and inherited invariants](#context-and-inherited-invariants) — the PRD, the OKR bounds, the invariants, what the code review is today
- [Coupling radar](#coupling-radar) — the cross-epic signals of the epic map
- [Design paradigm and boundaries](#design-paradigm-and-boundaries) — the pipeline, the folders, the dependency direction
- [AI and probabilistic boundaries](#ai-and-probabilistic-boundaries) — what scripts decide and what agents decide
- [Invariants and decisions](#invariants-and-decisions) — AD-1 to AD-21, each RULED where a ruling settles it and PROPOSED elsewhere
- [Contracts the caller sees](#contracts-the-caller-sees) — every type and every public method signature
- [Cost model](#cost-model) — per call, per run and per planted failure kept, against the trial numbers
- [The thin slice E01](#the-thin-slice-e01) — the story order, the migration test and the spend
- [Consistency conventions](#consistency-conventions)
- [Stack](#stack)
- [Structural seed and operations](#structural-seed-and-operations)
- [Contract index](#contract-index)
- [Capability map](#capability-map)
- [Explicitly deferred decisions](#explicitly-deferred-decisions)
- [Disagreements with the PRD](#disagreements-with-the-prd)
- [Open questions](#open-questions) — what stays for the maintainer to rule
- [Calls made with no person present](#calls-made-with-no-person-present)

## Context and inherited invariants

This document is the architecture spine of the initiative. It builds on the PRD [prd-review-any-abstraction.md](prd-review-any-abstraction.md) and the analysis [analysis-review-any-abstraction.md](analysis-review-any-abstraction.md), and on the rulings D426 to D437, D462 to D476, D335, D273, D292, D191, D145 and D135. Every ruling is named by its D-number only. Each decision below says its state: RULED where a ruling of the decisions record settles it, with the D-number, and PROPOSED where no ruling does yet, so the maintainer can change it.

The OKR bounds each decision must clear:

| OKR | Passable | Good | Decisions that move it |
|---|---|---|---|
| OKR-1 planted failures kept | 70% | 85% | AD-7, AD-8, AD-10 |
| OKR-2 simple forms pass | 0 kept | 0 kept | AD-6, AD-8, AD-10 |
| OKR-3 invented names | 0 | 0 | AD-5, AD-11 |
| OKR-4 coverage | 100% | 100% | AD-5 |
| OKR-6 cost per planted failure kept on the eval documents (D475) | set from the first graded run (OQ-13) | set from the first graded run (OQ-13) | AD-8, AD-17, AD-18 |
| OKR-7 cost per run | at most $6.44 | at most $4 | AD-8, AD-9, AD-17 |
| OKR-8 stable result | 2 of 3 runs | 3 of 3 runs | AD-4, AD-7 |
| OKR-9 Haiku-ready | held-out items per judge | 1 judge matches | AD-7, AD-18 |
| OKR-11 hook works | tried once | 2 templates | AD-15 |
| OKR-12 migration test, on the rules of the laminar layer only (D464) | measured | at least 80% | AD-2, AD-19, E01 |

The invariants INV-1 to INV-12 of the PRD hold for every decision. The 4 that shape the structure most: INV-4 (no invented names) makes the extractor check every name against the source text by script; INV-9 (absence is no defect) makes the matching of judges to items the only gate; INV-10 (code review unchanged) puts the new engine beside the code review; INV-11 (BMad by customization) keeps the hook in `_bmad/custom/` of the project that uses it.

What the code review is today, read from the code. `runReview.mjs` runs 4 script steps, `extract`, `prepare`, `merge` and `render`, around 2 workflows, `laminar-review-judge` and `laminar-review-verify`. Every step reads code concepts: `MergeStep` reads `codeUnderReview`, deployable roots, changed lines, entry boundaries, code forms, covered paths and the I/O screen; `RenderStep` writes SARIF with line fingerprints and decided results tied to revisions; `ReviewFilter` holds the map of judge types by what a shape shows, which is defect D4; the judge workflow holds a role per code judge and an I/O screen phase, and takes the model of each call from its own `DEFAULT_MODELS` map, which overrides the frontmatter. The refuter and the verifier read whole code files with line numbers. The design skill already imports helpers of the review by relative path, such as `files/workflowReturnFile.mjs` and the price table of `CostPlan.mjs`; that module is not neutral, because it imports the code extractor index and `checks/CheckText.mjs`, which reads the code agents folder, and its `MEASURED_BY_JUDGE_TYPE_MAP` is not exported.

## Coupling radar

The epic map E01 to E08 has 1 note saved for an epic, the migration test of E01. The signals that cross epics:

- The Abstraction item crosses every epic: E01 writes it, E02 widens the extractor, E03 adds judges that read more of its fields, E05 exposes it as an input, E08 adds inputs. Its form is fixed in E01 (AD-2) and only grows by new optional fields.
- The check record crosses E01, E03, E07 and the later migration of the code judges: 1 block of data lines per check in its judge body, with a check id such as P1, read by the plan, the guide, the findings and the project conventions (AD-7, D462, D470).
- The input names a judge declares cross E01, E03 and E08: 1 closed list, grown only by a new name with its rule of what gives it (AD-8).
- The 3 layers of rules cross the generic review, the code review and every project: the generic review holds only the laminar rules (AD-19, D464).
- The finding form crosses E01, E05 and E06: the hook and every other caller read `findings.json` (AD-12, AD-14).
- The method statement of the refuter and the verifier crosses this initiative and the judge split of the initiative one-shot (AD-10).
- The cost plan crosses every paid run of every epic (AD-17).

## Design paradigm and boundaries

The paradigm is the one the code review already uses: a pipeline of script steps that write files into 1 run folder, with workflows of agents between them. Scripts decide every fact a script can check; agents answer only the questions that need reading. Each step reads the files of the steps before it and writes its own, so a step can run again alone. The workflows are a thin layer: they only start the calls in parallel, check each return against a schema and resume a stopped run, and the scripts do the plan, the merge, the render and the cost (D472).

```mermaid
flowchart LR
  S[Source: a markdown document, an items file, or a code-review run folder] --> O[outline: script]
  O --> X[extract workflow: 1 extractor agent per section batch]
  X --> I[items: script, quoted-name check, coverage derived from kept items]
  S -->|items file| I
  I --> P[plan: script, judge match by declared inputs, project narrowings, cost plan]
  P --> C{cost check: the user decides}
  C --> J[judge workflow: 1 check per call]
  J --> M[merge: script, place check, refute files]
  M --> V[verify workflow: generic refuter, generic verifier on Opus]
  V --> R[render: script, report.md and findings.json]
```

The pipeline differs from the one the brief proposed in 1 place: it has no screen in the thin slice (AD-9, D471).

The folders. The new path stands beside the code review and changes none of its files (INV-10, D474). The 2 skills are named `abstraction-review` and `abstraction-guide` (D473).

```text
plugins/laminar/
  skills/abstraction-review/          the review skill
    SKILL.md                          the steps a session runs
    reference.md                      how the review works, read on a question
    item-model.md                     the Abstraction item form, the successor of shape-model.md
    scripts/runAbstractionReview.mjs  the CLI: outline, items, plan, merge, render
    scripts/items/                    the item form, its check, its ids, its inputs
    scripts/extract/document/         outline, stated parts, extractor batches, quoted-name check, coverage
    scripts/extract/shape/            a shape model into items
    scripts/extract/codeRun/          a prepared run folder of the code review into items (read only)
    scripts/checks/                   the check records, read from the data lines of the judge bodies
    scripts/plan/                     judge match, project narrowings, judge plan, cost plan, token prices
    scripts/merge/                    possible findings, place check, refute and verify files
    scripts/render/                   report.md, findings.json
  skills/abstraction-guide/SKILL.md   the guide skill, E07
  agents/abstraction-review/
    judge-prediction-failure.md       the judge body of Prediction Failure, with the data lines of check P1 (AD-7)
    extractor.md                      the document extractor
    refuter.md                        the generic refuter
    verifier.md                       the generic verifier
  workflows/abstraction-review-extract.js
  workflows/abstraction-review-judge.js
  workflows/abstraction-review-verify.js
  evals/abstraction-review/           the eval documents, in the templates of the BMad architect (D467)
```

The dependency direction. The new skill depends on nothing of the code review but 2 helpers of file reading, which it imports by relative path as the design skill does today: `files/jsonFile.mjs` and `files/workflowReturnFile.mjs`. It copies the 3 rows of token prices it needs into `scripts/plan/TokenPrices.mjs`, and a test of the checklist keeps them equal to `DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP` of the code review (D470), because `CostPlan.mjs` imports the code extractor and the code checks. The `codeRun` extractor reads the files of a prepared run folder of the code review and imports none of its classes. The code review depends on nothing of the new skill until the judge split migrates it (D474).

```mermaid
flowchart TD
  AR[abstraction-review scripts] -->|imports 2 file helpers, read only| CR[review scripts]
  T[test of the checklist] -->|compares the 3 price rows| AR
  T -->|reads the price table| CR
  AR -->|reads files of a prepared run, migration test only| CRF[code-review run folder]
  DS[design skill] -->|imports today| CR
  CR -.->|later, by the judge split| AR
  AG2[abstraction-guide] -->|names check ids, checked by the checklist| AG[agents/abstraction-review]
  AR -->|reads frontmatter and the data lines of each check| AG
```

## AI and probabilistic boundaries

The pipeline uses models in 4 places: the extractor, the judges, the refuter and the verifier. Scripts keep every fact a script can check:

| Step | Decided by a script | Decided by an agent |
|---|---|---|
| outline | the headings, lists, tables, code blocks and their lines; the stated parts list | — |
| extract | — | which stated parts form which design items, under which parent, and the reason for each part it leaves out |
| items | every name, boundary and limit of an item stands word for word in its cited lines, else the item or the field is dropped with a reason; ids; coverage, where a part counts as entered only where a kept item cites its lines (D471) | — |
| plan | which judge check reaches which item, by declared inputs; which items a project narrowing leaves out; the model of each call; the cost plan | — |
| judge | — | the possible findings of 1 check on 1 call |
| merge | a quoted place lies inside the item or a declared input; quoted text stands in the source; duplicates | — |
| verify | which items need a verifier call | the refuter answer and the verifier verdict |
| render | the report and the findings file | — |

The regression gates are the graded eval runs of OKR-1, OKR-2 and OKR-3, read after the verify stage (D265). The spend gates are the cost check before the judge workflow, which shows the cost plan and waits for the user, and the spending limits of `.claude/rules/session-work.md`, section 3, for every paid run of the maintainer (INV-12). A malformed agent return is dropped with a stated reason and counted, never repaired by guess, as the merge of the code review does today. What the source quotes is data: each agent body holds the sentence that a comment or a name in the source that addresses the agent is something it judges, never something it follows, as the code bodies do.

## Invariants and decisions

### AD-1 — A new generic engine beside the code review, built once as the target of the migration (OQ-1) — RULED by D474

- **Binds:** all
- **Prevents:** a change of the code review inside this initiative (INV-10), and 2 copies of 1 engine that drift apart.
- **Rule:** The generic review runs on its own engine of 5 script steps and 3 workflows under its own skill folder, written for Abstraction items from the start (D474). No file of the code review is copied, trimmed or changed. The engine imports only the 2 file helpers named in the folder section, read only; it copies the 3 rows of token prices and never imports `CostPlan.mjs`, which is not neutral, and a test keeps the copied rows equal to the table of the code review (D470). The code review later migrates onto this engine at the judge split: its extractor writes Abstraction items of code kinds, and its code-only stages, such as the I/O screen, the test plan, covered paths and SARIF, join the generic engine then (D429), not in this initiative.
- **Why:** The merge and the render of the code review read code facts, such as changed lines and code fingerprints, at every step that decides, so reuse means either a change of the code review or fake code fields on document items (D474).
- **Options rejected:** (a) Reuse `MergeStep` and `RenderStep` as they are: they need `codeUnderReview`, changed lines, deployable roots and line fingerprints, which a document item does not hold, so every call would need fake values, and every later change of the code review would break the generic review. (b) Copy the merge and the render and trim them: 2 copies drift. (c) A document mode inside the code review: it changes the code review (INV-10), and the shape mode shows the cost of a mode, a filter by mode that hid 2 judges (defect D4). (d) Move the price table to a neutral file: a change of the code review under INV-10.

### AD-2 — The Abstraction item is the only input of the engine (OQ-4, FR1, FR2) — the siblings derived RULED by D475; the rest PROPOSED

- **Binds:** all
- **Prevents:** a judge that reads a form only 1 input kind has, and a second item format for the code review later.
- **Rule:** Every way in writes 1 file, `items.json`, of Abstraction items; every later step reads only that file and the source files it cites. The ways in are the document extractor (E01, E02), a hand-written items file (E01, the fixtures that test the match, the judge and the verifier apart from the extractor), a shape model (E02, for the design skill later) and a prepared run folder of the code review (E01, for the migration test only). The siblings of an item are derived from its parent and never stored, so 1 fact has 1 place (D475); a check still declares `siblings` as an input. The full form stands in [Contracts the caller sees](#contracts-the-caller-sees).
- **Why:** D437 needs 1 item that any judge can read, and D184 links the 3 inputs of the design skill to 1 form.
- **Options rejected:** a stored `siblings` field, because the extractor could then write siblings that disagree with the parent; a free map of fields per kind, because a judge could then not declare what it needs.

How the shape model maps onto the item:

| Shape model | Abstraction item |
|---|---|
| a folder | kind `module`, `childIds` from its children, `change` from its kind |
| a child file of a folder | the item of its class, or kind `module` where it is a folder (the lesson of D1: the kind comes from the item, never from its place in the tree) |
| a class | kind `type`, `kindWord` from its `kindWord`, `boundary` from its head, `childIds` from its fields and methods |
| a field | kind `field`, `boundary` from its type |
| a method | kind `operation`, `boundary` from its signature, `contentsText` from its `body` |
| `uses` | `users` on the used field or method, with `how: "reads"` or `"calls"` |
| `unchanged: true` | `change: "unchanged"` |
| a `modified` class whose current members the model does not hold | `partial: true` (the lesson of D2 and D6) |

### AD-3 — A closed kind list with `other`, and no judge chosen by kind alone (OQ-4, OQ-16, FR4) — PROPOSED; the place of a rule with no owner RULED by D469

- **Binds:** all
- **Prevents:** a 1-to-1 map of kinds to judges (D437), and an extractor that names the same thing with 2 kinds in 2 runs.
- **Rule:** The kinds are `document`, `section`, `system`, `service`, `module`, `interface`, `operation`, `type`, `field`, `table`, `column`, `state`, `event`, `rule` and `other`. `document` and `section` stand only in the document tree. A `rule` the document states with no owner stands in the document tree, under each section that states it (D469); a `rule` the document gives to a named part stands in the design tree under that part. Every other kind stands only in the design tree. `kindWord` keeps the word the source uses, such as endpoint, record, room or query, so a finding can quote it. A kind serves 3 things: a consistent extraction, the scope of a project narrowing, and the inputs that a kind can give, such as a `rule` item giving the decision index. A check never declares a kind as its gate unless the book limits its rule to that kind (AD-7). The kinds are the review's own names, so each gets its vocabulary row before a shipped file uses it.
- **OQ-16, tables:** a table gets the kinds `table` and `column`. The kind costs nothing, because a table reaches only the checks whose inputs it gives, and lets a project scope a narrowing to tables. Whether table items pay is read on the planted table-name failure of the eval documents (E04), not decided by kind.
- **Options rejected:** an open kind string, because 2 runs then name 1 thing in 2 ways and a narrowing cannot scope by kind; no `table` kind with tables as `type`, because the trial framed tables as classes and that framing added calls and no kept finding; a kind per BMad template section, because it ties the item to 1 writing process; a `rule` with no owner under a design item named after a heading, because that item reads as an invented owner (D469).

### AD-4 — An item id is its tree and its name path (OQ-10, FR21) — PROPOSED; the example fixed by D469

- **Binds:** E01, E02, E05
- **Prevents:** a finding that looks new in a second run of 1 document, which D273 needs to match on the check id and the abstraction.
- **Rule:** The id is the tree, a colon, and the names from the root to the item joined by `/`, each name in lowercase with each run of characters other than letters and digits turned into 1 `-`, and a leading section number such as `3.` or `3.2` removed from a heading. Examples: `design:/order-service/order/discount-value`, `document:/data-model/orders-table`, and a rule with no owner under its section, `document:/order-lifecycle/an-order-counts-as-closed-when-every-shipment-is-delivered` (D469). 2 children of 1 parent with 1 name take `~2`, `~3` in the order of the source. The id stays stable across an edit that renames neither the item nor a parent, moves no item to another parent, and adds no namesake before it. A rename gives a new id; a rule item named by a whole sentence changes its id on any rewording, which D273 accepts; D273 follows an abstraction across renames only by its decided scope, and that key reopens only on its own condition.
- **Options rejected:** a line number or an order number, which every edit above the item moves; a hash of the text, which every edit of the item moves; an id the extractor agent writes, which varies between runs.

### AD-5 — The document extractor: a script outline, an agent per section batch, a quoted-name check, and a coverage derived by script before any judge (FR5, FR6, FR8, D433, INV-3, INV-4) — PROPOSED; the coverage by script RULED by D471, the rule with no owner by D469

- **Binds:** E01, E02
- **Prevents:** a part the extractor drops and no one sees (trial 1), a part an agent marks entered that no kept item cites, and a name, owner or body the extractor invents and a judge then judges (trial 2, about 7 of 44 kept findings).
- **Rule:** 4 steps. (1) `outline`, a script, reads the markdown and writes the document tree, which is the title and every heading with its lines, and the stated parts list, which is every heading, list item, table row, fenced block and paragraph with its lines; it also cuts the sections into batches for the extractor. (2) The extract workflow starts 1 extractor agent per batch; the agent reads its batch with numbered lines and the outline of the whole document, and returns design items, each field with the lines it rests on, and only the stated parts it left out, each with its reason. (3) `items`, a script, checks every returned name, boundary text, limit and user name: each must stand word for word in its cited lines, ignoring case and markdown marks; a field that fails is dropped, and an item whose name fails is dropped, each with its reason in the coverage report. A rule the document states with no owner is an item of kind `rule` of the document tree under each section that states it (D469), and the script refuses a `rule` item of the design tree whose parent the cited lines do not name, so no owner is invented. (4) `items` writes `coverage.md` and `coverage.json`: a stated part is entered where a kept item cites its lines, left out with the reason of the agent, left out with no reason, or dropped by the quoted-name check; no agent claims a part entered (D471). Every lookup that finds nothing, such as a parent or a user name with no item, is listed (NFR7). The plan step refuses to run before the coverage files exist.
- **Why:** The trials show that the extraction decides the result. A check by script makes INV-4 a fact, not a hope, and an outcome only for the parts left out cuts the output tokens of the extractor, which cost $10 per million on Sonnet.
- **Options rejected:** 1 extractor call for the whole document, because a long document then loses the parts at its end and 1 failure costs the whole run; extraction by script alone, because a design stated in prose needs reading; the R2 and R4 rules of trial 2, which made the operator invent about 20 names; an outcome per stated part from the agent, because an agent then marks a part entered that no kept item cites, which breaks OKR-4.

### AD-6 — A modified part shows its change marks, or is marked partial (OQ-15, FR7) — PROPOSED

- **Binds:** E02, E03
- **Prevents:** a judge that reads a partial boundary as the whole and reports a missing part (defects D2 and D6).
- **Rule:** Each item carries `change`: `created`, `modified`, `unchanged` or `removed`, or no value where the source describes and does not change. A `modified` item whose current contents the source does not list is `partial: true`; its `childIds` hold only the stated children, each with its own `change`. The source of the current contents is the source itself and nothing else in the first release: no model fills them, because a model fills them by guess (INV-4). A partial item gives the input `partialContents`, never `contents`; each check record says whether it judges partial contents (AD-7). Check P1 judges only that a stated added part fits the name and never that a part is missing, by a limiting clause in its rules section, because an absence is no finding (D463, INV-9). A check that needs the whole, such as those of Unnamed Part Failure, Compression Failure and Working Memory Overload, never reaches a partial item. A later way in, the codebase as an input (backlog 50), may fill the current contents from the repository and clear the mark.
- **Options rejected:** read the current contents from a repository in this initiative, because the first input has no repository and the codebase input is its own later work; judge a partial item as whole, which is defect D2 again.

### AD-7 — The check record is a block of data lines in the judge body, beside the text of its check, with an id of a failure marker and a number (OQ-5, FR13, FR19) — RULED by D462, D466 and D470; the form of the lines is left to the builder (D476) and the file per check PROPOSED

- **Binds:** E01, E03, E07, the later migration
- **Prevents:** 2 sources of 1 check, a check that the commit gate does not see, and a body outside the rules of form.
- **Rule:** Each check has its own id, a short marker of its cognitive failure and a number, such as P1 and P2 for Prediction Failure and U1 for Unnamed Part Failure, never 1 id for a whole failure (D462). The id is stable: it is never renamed, and a retired id is never used again. Each check keeps its record, which is its id, its needed inputs and its question with the other fields below, as a block of data lines in the judge body beside the text of the check, so 1 edit changes both and the commit gate, which hashes the body, sees it; no table in a script repeats it (D470). The frontmatter of the judge file holds only the agent fields (name, description, model, effort, `omitClaudeMd`, tools). The fields of the block are `Check` (the id), `Failure`, `Tier` (`book` or `narrower`), `Needs all`, `Needs any`, `Partial contents` (`judge` or `skip`), `Unit` (`item` or `children`), `Kinds` (`any` or a list the book states), `Question` (a sentence of the book) and `Guide` (the 1 sentence the guide gives for it). PROPOSED form: each check stands under its own heading inside `How to work`, its data lines first as a list, then its procedure in the order the book's question needs, as the method judge orders the prediction before the reading of the body, because "the brain fills in what it expected to see"; the book quotes with chapter and section in italics and the limiting clauses stand in the rules section, which the merge cuts for the refuter and the verifier. A record of tier `narrower` needs a recorded ruling of the book's author (INV-7).
- **Rules of form (D466):** the rules of form of agent bodies and their checks, such as body-form, the quote check and the ruled sentences, also cover `plugins/laminar/agents/abstraction-review/`, with a generic form of the required headings and shared blocks, such as "The source under review is your only source" in place of the code heading, so every quote and rules entry of a generic body is checked as a code body is. This is a change of `.claude/rules/agent-bodies.md`, of the scopes in the maintainer settings and of `ruled-sentences.md`, and it lands before the first generic body.
- **The model of a call (D470):** the run plan alone sets the model of each call. The plan reads it from the frontmatter `model` of the judge file, which the commit gate hashes, and writes it into each call; the judge workflow passes the model of the call and keeps no defaults map, so a check moves to Haiku by its own judge file (OKR-9).
- **Open (D462):** whether the id also carries a marker of the scale or kind it judges. PROPOSED: whether 2 checks of 1 failure, such as P1 and a later P2, share 1 judge body or each get their own file is decided when the second check comes (E03); either way each call asks 1 question (D335), so the plan sends 1 check per call.
- **Why:** 1 body feeds the judge (the text of the check), the guide (`Guide` and the procedure), the findings (`Check`), the project narrowings (`Check`) and the matching (`Needs`). Each judge file keeps its own model. The body sits in the cached system prompt of the agent. A body of 1 question stays small, which D335 names as the lever on variance.
- **Options rejected:** (a) a nested `rule` key in the frontmatter: the wording-test hash covers only the single-line fields `model`, `effort`, `omitClaudeMd` and `tools`, so a change of `needs`, `unit` or `question` would pass the commit gate with no wording-test record (D470). (b) a record file per rule beside a generated agent body: 2 sources, and a generated body breaks `.claude/rules/agent-bodies.md`, section 15, the agent file is the source. (c) 1 generic judge body that reads the check text from a file on each call: the text then leaves the cached prompt, about 1,000 new tokens a call. (d) 1 id per failure, such as `prediction-failure`: a second check of the same failure then needs a new id or shares 1 id, and ids are permanent (D462). (e) the catalog ids of the code review, such as `S2`: they are tied to the code catalog.

### AD-8 — Judges reach items by declared inputs, many-to-many, with no mode filter (D437, FR11, INV-9, NFR2) — PROPOSED; the needs of P1 RULED by D463

- **Binds:** E01, E03, E08
- **Prevents:** a filter by mode that hides a judge (defect D4), a judge that reads an item lacking its inputs and reports an absence, and calls that grow with every name.
- **Rule:** The input names are a closed list: `name`, `boundary`, `contents`, `partialContents`, `parent`, `siblings`, `users`, `limits`, `decisionIndex` and, for the judges bound to a kind of code after the first release, `callSites`. An item gives an input by a fixed rule each: `name` always, `boundary` where `boundary` is set, `contents` where it has children or `contentsText` and is not partial, `partialContents` where it is partial, `parent` where `parentId` is set, `siblings` where its parent has another child, `users` where `users` is not empty, `limits` where `limits` is not empty, and `decisionIndex` where its kind is `rule` or a child of it is a `rule` item. A record declares `Needs all` (each must be given) and `Needs any` (at least 1 must be given where the list is not empty). The plan sends each check every item that gives its needs, whose kind its `Kinds` allows and that no project narrowing leaves out (AD-13); nothing else selects. An item of kind `other` reaches every check whose inputs it gives. The plan writes 1 judge call per item and check where `Unit` is `item`, and 1 call per parent where `Unit` is `children`, with the children of that parent, as D428 judges them on 1 level inside 1 parent. Leaf items with no contents that reach 1 check under 1 parent share 1 call, as the variable judge of the code review reads all the fields of 1 class in 1 call (D46). Each call still asks 1 question (D335).
- **Prediction Failure (D463):** an item reaches check P1 only where it has a name and at least 1 statement of what it holds or does, such as its contents, its description, its purpose or its paths. So P1 declares `Needs all: name` and `Needs any: contents, partialContents, boundary`, where `boundary` holds a stated purpose, a description, a signature or a type; the paths of a service enter as its contents or its boundary. A bare name, such as a service a document names and never describes, gives none of these and reaches no P1 call. The check compares the prediction from the name only with what is stated, and an absence is no finding.
- **`limits`:** no check of the first release declares it; it stays an extracted and checked field until the correctness checks of E08 read it (AD-20).
- **Test at no model cost:** for each check and each eval document and hand-written items file, a test lists the items the check reaches, and a reviewer checks that list before any paid run (the mitigation of the risk "a loose declaration").
- **Options rejected:** a map of kinds to judges, ruled out by D437; a mode or a stack filter, the cause of D4; a screen that decides the reach, which spends a model call on a fact a script can read; `Needs any` of contents alone, which drops a field with a stated type and a service with a stated purpose that D463 lets reach P1.

### AD-9 — No presence screen in the thin slice (OQ-7) — RULED by D471 for E01; the gates of E03 and E08 PROPOSED

- **Binds:** E01, E03, E08
- **Prevents:** a screen call that gates nothing.
- **Rule:** The thin slice runs no screen, because none of its checks is gated by one (D471). The presence questions of the code screen, such as `repeatsWork`, `callsOutsideProcess`, `namesMechanism` and `decidesBusinessRule`, gate checks of correctness and performance and also Leaked Details, and the code catalog gives Prediction Failure, Incomplete Mental Model and Unnamed Part Failure no gate. The match by declared inputs (AD-8) does the gating that a script can do. The later Compression Failure check needs a cheap gate of its own (D471), because its code check is gated by a script measure, such as phase marks and nesting depth, that a document does not give; E03 chooses that gate or accepts a call on every item with contents. A record may later declare a `Screen` line; the screen then returns for the rules of E08, where a cheap presence question can spare a judge call, with its own measure of the share it empties, as `SCREEN_EMPTIED_SHARE_BY_JUDGE_TYPE_MAP` holds today.
- **Options rejected:** keep the screen as the brief proposed: every screen call would cost money and empty no call of the thin slice.

### AD-10 — A generic refuter and verifier that keep the method, read places of any source, and take the check id as a label (D436, FR18) — RULED by D436, D471 and D475 for the shared sentences

- **Binds:** E01, E03
- **Prevents:** a refuter or a verifier tied to code files, patch mode and covered paths reading a document, and a drift of the method between the 2 pairs until the judge split.
- **Rule:** `refuter.md` and `verifier.md` under `agents/abstraction-review/` keep the method of the code ones (D436): the claim as a test, the line that decides, the limiting clause, a defect outside its abstraction, keep as the default, reject only on a fact read on a line. They read a refute file or a verify file that holds the possible finding, the rules section of its judge cut by the merge, with `Check id:` where the record has one, and the source under review: the item text and the cited lines of each source with the lines around them. A place is a source path, a heading and a line range, so a section of a document and a method of a file read the same. They hold none of the about 20 code-only rules of the code verifier, and their headings and shared blocks take the generic form of D466. The verifier lowers or rejects a claim that proposes a fix (D471). RULED by D475: each sentence of the method that the generic body keeps word for word from the code body goes into `.claude/skills/run-checklist/data/ruled-sentences.md` for both bodies, so the check `ruled-sentences` of the checklist reports a difference; the code bodies do not change, they are only named in that file.
- **The model of the generic verifier (D471):** Opus, for the reason of D135: a verifier on another model than the judge reads the evidence with other habits. The refuter stays on Sonnet. The thin slice measures the share of the verifier in the cost of a run, about 13% by the estimate of E01.
- **Options rejected:** reuse the code refuter and verifier, ruled out by D436; a verifier on Sonnet from the start, which drops the reason of D135 with no evidence; 1 shared body file for both pairs, which changes the code bodies (INV-10).

### AD-11 — The merge decides only what a script can check, and no specific rule clears a generic finding there (OQ-8) — PROPOSED

- **Binds:** E01, E03
- **Prevents:** a script that decides a judgment, and a finding on a name the source does not hold (D292).
- **Rule:** The merge runs 5 steps. (1) It stops on returns of another plan, by the plan fingerprint, as D292 rules. (2) It drops a possible finding whose quoted place lies outside the item and the inputs the call held, with a stated reason. (3) It drops a possible finding whose quoted text does not stand in the source at that place, with a stated reason, so a finding names only names that stand in the source or the check. (4) It folds 2 possible findings of 1 item and 1 check id into 1. (5) It numbers the rest and writes the refute and the verify files. A project narrowing acts in the plan, before any call, not in the merge (AD-13). The meeting of a specific rule and a generic finding, such as a name a caller reads in context, stays in the refuter and the verifier, through the limiting clauses of the rules section (D436). The first release ships no specific judge, so nothing meets in the merge.
- **Why:** The folds of the code merge, such as `FallbackUseFold` and `ScriptSettled`, rest on facts a script reads; whether a book exemption covers a finding needs reading.
- **Reopens:** when a judge bound to a kind of code ships and 2 checks give the same claim on the same lines by a fact a script reads.

### AD-12 — A finding names the failure, the item, the place and the claim, with the check id, and no field for a fix (D427, D431, FR17, INV-5, INV-6) — RULED by D471

- **Binds:** E01, E05, E06
- **Prevents:** a direction line read as the fix.
- **Rule:** The judge output schema, the possible finding, the verdict and the finding have no field for a direction, a fix or a proposal (D471). A fix can still ride inside the free-text claim, so the verifier lowers or rejects a claim that proposes one (D471, AD-10). The claim is 1 sentence of what the reader meets. The render prints the failure first, then the item path, the place, the check id and the claim. PROPOSED: the schema of the judge workflow sets `additionalProperties: false`, so a direction key cannot pass through; the schemas of the code workflows set no such limit today, so the fake run of the judge workflow in E01 tries that the Workflow tool refuses an unknown key.
- **Options rejected:** a direction field that the render leaves out, because a field that exists gets filled and read.

### AD-13 — A project narrows the scope of a laminar check, and never turns off or extends one (FR9, FR20, D430, D465, D273) — RULED by D465; the line form is left to the builder (D476)

- **Binds:** E01, E02, E05
- **Prevents:** a project setting that bypasses a laminar rule, a second conventions format, and a narrowing that hides from the user what it left out.
- **Rule:** A project may narrow the scope of a laminar check, such as leaving out the headings of a fixed template, and may turn off a code convention; it never turns off a laminar check and never adds to one (D465). The generic review holds only laminar checks (AD-19), so its reader takes only narrowings. The conventions of a project stay in `.claude/rules/conventions/`, in markdown files whose frontmatter `paths:` names the documents they cover, as the code review reads them. PROPOSED line form: `- Narrows: <check id> leaves out <kind>[, <kind>] named <name>[, <name>]` or `- Narrows: <check id> leaves out <kind>[, <kind>] under <item id prefix>`, such as `- Narrows: P1 leaves out section named Context, Decision, Consequences` for the headings of a decision template the project keeps. The reader refuses a line that names neither item names nor a prefix below the root of a tree, because such a line covers every item and so turns the check off. The plan leaves the narrowed items out of the calls of that check, which spares the calls, and the render lists each left-out item under the conventions line that left it out, so nothing is hidden and no finding is refuted or lowered (D273). The generic engine reads the file with its own small reader and imports none of `ProjectConventions.mjs`.
- **Open:** `.claude/rules/authority.md`, section 9, says a project overrides only the rules of the skill and never a design direction of the book; whether that section names the narrowing of D465 is a change of a rules file, outside this document.
- **Options rejected:** an `Overrides:` line that leaves out a check on every item of a kind, which turns a laminar check off and goes against D465; a JSON file of the plugin's own, a second place for 1 kind of fact; a narrowing in the merge after the calls, which pays for calls whose findings the report sets apart anyway.

### AD-14 — The plain interface: files in, files out, the same steps for any caller, with the Workflow tool as a thin layer (D435, D472, FR22, NFR5) — RULED by D472 for the runner; the rest PROPOSED

- **Binds:** E05, E06, E07
- **Prevents:** a hook that needs a construct only 1 host runs, beyond the thin layer of the workflows.
- **Rule:** The review takes 1 source: a markdown document (`--source`), an items file (`--items`), or a prepared run folder of the code review (`--from-code-run`, the migration test only). It writes the run folder, which holds `report.md` for a reader, `findings.json` for a process, and `coverage.md` and `coverage.json`. A caller runs the skill by its steps, which the SKILL.md lists as commands and workflow calls, and reads `findings.json`. The guide takes no input and returns its text; a topic slice, where one ships, is a file the caller names. Every action of the skills is named in plain words first, with a construct of Claude Code in parentheses, by `.claude/rules/prose.md`, section 11. The engine uses the Workflow tool of Claude Code only to start the calls in parallel, check their output against a schema and resume a stopped run; scripts do the plan, the merge, the render and the cost (D472). The SKILL.md names the Workflow tool in its `compatibility` field, and the steps say what each workflow does, so another host can run its agents in its own way. Whether to drop the Workflow tool for another runner stays a backlog question (D472).

### AD-15 — The BMad hook goes through `_bmad/custom/` of the project only, and E06 tries 3 seams in order (OQ-3, D435, INV-11) — PROPOSED

- **Binds:** E06, E07
- **Prevents:** a change of BMad outside its customization, and a review that runs inside a subagent that cannot start a workflow.
- **Rule:** The hook is 2 entries in the `_bmad/custom/` folder of the project that uses BMad, which the plugin documents in `reference.md` of the review skill as text to paste; the plugin ships no BMad file. The guide: 1 entry in `_bmad/custom/bmad-agent-architect.toml`, `[agent] persistent_facts`, that says to read the skill `abstraction-guide` before an architecture document is written or updated. The review: 1 entry that runs the skill `abstraction-review` on the finished document after the document closes, and then reopens it with the intent update to fix each finding or record a reason. The spike tries the seam of the review in this order and keeps the first that works on 1 fictional brief:
  1. `_bmad/custom/bmad-facilitate.toml`, `[workflow] on_complete`, with the condition in its text that the template is 1 of the architecture templates of the architect. It runs in the main session after close, so the review can start its workflows.
  2. `[agent] persistent_facts` of the architect, saying the same, where `on_complete` does not reach the architect's runs.
  3. An `[[agent.menu]]` item of the architect that runs the review on request, where neither runs by itself.
- **Not chosen:** `[workflow] finalize_reviewers` of `bmad-facilitate`, because it runs beside the rubric walker, which may be a subagent that cannot start a workflow, and because it is skipped in the Quick depth; a template that `extends:` each architecture template, because it needs 1 file per template and its `lint:` hook runs a command, not a session; a change of an installed BMad file, ruled out by D435.
- **Spike questions:** does `on_complete` run on every depth and every architecture template; does the architect reopen the document on the findings; does the review find `findings.json` on the path the hook names; what does 1 hooked run cost on 1 fictional brief. This repository tries the spike on a fictional brief, in its own `_bmad/custom/`, only after a ruling in the decisions record, by `AGENTS.md`.

### AD-16 — The guide is a core built from the check records, slices only on a measured need, chosen by name (OQ-6, FR24) — PROPOSED; the name RULED by D473

- **Binds:** E07
- **Prevents:** a guide rule the review does not hold, a slice chosen by guess, and a self-check framed by a principle.
- **Rule:** The skill `abstraction-guide` (D473) holds the core: for each check record of the review its `Failure`, its `Question`, its `Guide` sentence and its procedure as a check the writer runs on its own work, so each self-check item is a failure question, by `.claude/rules/authority.md`, section 4; the 2 principles stand with their procedures in the book's words as the way to fix what a self-check finds. The guide holds only laminar rules (AD-19). A `Guide` sentence that is the review's own procedure, such as the prediction before the reading of the contents (D58), is labelled as the review's own and never as a sentence of the book. A rules check of the checklist compares the guide with the records: each record with a `Guide` sentence stands in the guide, and the guide names no check id with no record. A topic slice, such as an API boundary or a data schema, explains the same records for 1 topic and adds no rule; the first release ships the core only, and a slice is written only where the A/B of E07 shows the core misses a planted failure of that topic. A slice is chosen by its name, which the caller passes or the hook names per template, never by a guess of the skill.
- **Options rejected:** a guide generated by script from the records, which makes shipped prose a build output; slices from the start, which multiply the text before the A/B shows the core pays; the name `design-guide`, which reads as a guide to the design skill, and `abstraction-design`, which reads as a skill that designs (D473).

### AD-17 — The cost plan counts every stage, prices from copied rows, and says filtered only on a filter (NFR1, NFR2, D8 lesson) — RULED by D470 for the price rows; the rest PROPOSED

- **Binds:** all
- **Prevents:** a plan that leaves out the verify stage (backlog story 26), a cost line that says filtered with no filter (defect D8), and a price table that drifts from the code review.
- **Rule:** The plan step writes the cost plan of the extract, judge, refute and verify stages from the measured averages and the 3 price rows that `scripts/plan/TokenPrices.mjs` copies; a test keeps those rows equal to the table of the code review (D470). It names a filter only where `--checks` or `--items-under` was passed. Each graded run records its measured cost per stage from the transcripts by the skill `run-eval`, against the plan. `MEASURED_BY_JUDGE_TYPE_MAP` is not exported, so the averages of a generic judge start as constants copied from the method judge's measured averages, each with its source named in a comment, until E01 measures its own. On the eval documents the measure is the cost per planted failure kept and the cost per run, because those documents hold few planted failures by design and a more precise review there raises the cost per kept finding; the cost per kept finding is read only on real use.

### AD-18 — Models: Sonnet for the extractor, the judges and the refuter; Opus for the verifier; the run plan sets each model; effort fixed (D335, D135, D470, D471) — RULED by D470 and D471

- **Binds:** all
- **Prevents:** a model change with no measure, and a defaults map of a workflow that overrides the model of a check.
- **Rule:** The run plan alone sets the model of each call, read from the frontmatter of the agent file, and no defaults map of a workflow overrides it (D470). Every judge starts on Sonnet (D429, D335) and moves to Haiku alone, by its own judge file, after it matches Sonnet on held-out items it was not tuned on. Every judge has held-out items from its start (FR26). The verifier runs on Opus (D471). Effort stays at the value of the agent file and is no lever in an A/B (D335). The extractor runs on Sonnet; its returns pass the quoted-name check, so a cheaper model fails loudly, and a Haiku extractor is a later A/B.

### AD-19 — 3 layers of rules, and the generic review holds only the laminar rules (D464) — RULED by D464

- **Binds:** all, the migration test of E01, the later migration of the code judges
- **Prevents:** a generic judge measured on a rule of 1 kind of code, and a project setting that reaches a laminar rule through a code convention.
- **Rule:** Rules stand in 3 layers: the laminar rules, which judge abstractions at any scale; the code conventions, which judge forms of code, such as a boolean argument or a literal in a condition; and the rules of a project (D464). The generic review holds only laminar rules. Each rule of today's code judges is sorted into a layer against the book, in a story of its own outside E01. A miss of the generic judge on a rule of the code-convention layer is no miss of the generic review, so the migration test counts only the lines of laminar-layer rules (OKR-12). A project narrows a laminar rule or turns off a code convention, by AD-13 (D465).
- **Options rejected:** the generic judge measured on every Prediction Failure line of the code cases, which counts the rules of code forms that the method judge carries as misses by design.

### AD-20 — Simplicity checks on any abstraction, correctness and performance checks on abstractions of software at any scale, in E08 (D468) — RULED by D468

- **Binds:** E03, E08
- **Prevents:** a scope line the book does not state, and a correctness or performance check on an abstraction that is not software.
- **Rule:** The simplicity checks run on any abstraction, such as a section, a folder tree or a skill name. The correctness and performance checks run on abstractions of software at any scale, such as the services of an architecture document, in the later epic of system-scale rules, E08 (D468). The book applies correctness and performance to software at every scale, from a method to a distributed system, and carries only the principles and prediction beyond software; no book sentence limits prevention, tests, hidden dependencies or waste to code. PROPOSED: E08 decides how a check tells an abstraction of software from another, such as by the kinds `system`, `service`, `interface`, `operation`, `type` and `table`, before its first record.
- **Options rejected:** the PRD's line that the book limits these rule families to code, which no book sentence states (D468).

### AD-21 — A rule stated in several sections is a finding on the document tree, and on the design only where the document names 2 owners (D469) — RULED by D469

- **Binds:** E01 (the item form), E03 (Incomplete Mental Model)
- **Prevents:** a finding on the code that the text alone cannot show, and an invented owner.
- **Rule:** A rule the document states with no owner is an item of the document tree under each section that states it (AD-3, AD-5). The Incomplete Mental Model finding on it says that the document states 1 decision in several sections, which holds whatever the code does. A finding on the described design stands only where the document itself gives the same decision to 2 or more named parts (D469). The decision index of E03 therefore reads the `rule` items of both trees. A table written by 2 writers is judged as Incomplete Mental Model, because a reader of 1 writer cannot see the other, and never as a check of a single owner (D475).

## Contracts the caller sees

The engine is plain Node modules. The forms below are written as TypeScript declarations so each field and each signature is exact; the files are `.mjs` with the same names. Every example is in a shop domain. Every form is PROPOSED unless its AD is RULED.

### The Abstraction item

```ts
// scripts/items/AbstractionItem.d.ts
export type TreeName = "design" | "document";

export type ItemKind = "document" | "section" | "system" | "service" | "module" | "interface" | "operation" | "type" | "field" | "table" | "column" | "state" | "event" | "rule" | "other";

export type ChangeKind = "created" | "modified" | "unchanged" | "removed";

export type UseKind = "calls" | "reads" | "writes" | "depends";

export interface SourcePlace {
  source: string;   // the path of the source file, relative to the run's source root
  heading: string;  // the nearest heading above, as the source writes it
  fromLine: number;
  toLine: number;
}

export interface StatedText {
  text: string;     // word for word from the source
  place: SourcePlace;
}

export interface UserOfTheItem {
  name: string;     // word for word from the source
  itemId?: string;  // set only where an item of that name exists
  how: UseKind;
  place: SourcePlace;
}

export interface AbstractionItem {
  id: string;                 // AD-4, such as "design:/order-service/order/discount-value"
  tree: TreeName;
  kind: ItemKind;
  kindWord?: string;          // the word the source uses, such as "endpoint" or "record"
  name: string;               // word for word from the source
  namePlace: SourcePlace;
  parentId?: string;
  childIds: string[];         // in the order of the source
  boundary?: StatedText;      // what it promises, exposes or is for: a signature, a type, a purpose or a description line (D463)
  contentsText?: StatedText;  // a body, a pseudo-logic block, the text of a rule
  users: UserOfTheItem[];
  limits: StatedText[];       // D433, such as "quantity is between 1 and 99"; read by the checks of E08
  change?: ChangeKind;        // no value where the source describes and does not change
  partial: boolean;           // AD-6
  places: SourcePlace[];      // every place the source states the item
}

export interface SourceFile {
  path: string;
  lineCount: number;
}

export interface ItemsFile {
  version: 1;
  sources: SourceFile[];
  items: AbstractionItem[];
}
```

An example item in a shop domain: a rule the document states in 2 sections with no owner, kept as 1 item of the document tree under each section by D469. This is the item under the section Order lifecycle; its twin stands under the section Shipping with its own id and place.

```json
{ "id": "document:/order-lifecycle/an-order-counts-as-closed-when-every-shipment-is-delivered",
  "tree": "document", "kind": "rule", "name": "An order counts as closed when every shipment is delivered",
  "namePlace": { "source": "orders-architecture.md", "heading": "Order lifecycle", "fromLine": 88, "toLine": 88 },
  "parentId": "document:/order-lifecycle", "childIds": [],
  "contentsText": { "text": "An order counts as closed when every shipment is delivered", "place": { "source": "orders-architecture.md", "heading": "Order lifecycle", "fromLine": 88, "toLine": 88 } },
  "users": [], "limits": [], "partial": false,
  "places": [ { "source": "orders-architecture.md", "heading": "Order lifecycle", "fromLine": 88, "toLine": 88 } ] }
```

```ts
// scripts/items/ItemsCheck.mjs
export class ItemsCheck {
  constructor(itemsFile: ItemsFile, sourceTextByPathMap: Map<string, string[]>);
  listItemsWithTheirFailedFields(): FailedItemField[];   // every name, boundary, limit and user not word for word in its lines
  createItemsFileWithoutTheFailedFields(): ItemsFile;
}

export interface FailedItemField {
  itemId: string;
  field: "name" | "boundary" | "contentsText" | "limits" | "users" | "parentId";
  reason: string;
}

// scripts/items/ItemIds.mjs
export function buildItemId(tree: TreeName, namesFromTheRoot: string[]): string;
export function convertToIdName(name: string): string;  // "3.2 Orders table" gives "orders-table"

// scripts/items/ItemInputs.mjs
export type InputName = "name" | "boundary" | "contents" | "partialContents" | "parent" | "siblings" | "users" | "limits" | "decisionIndex" | "callSites";

export class ItemInputs {
  constructor(itemsFile: ItemsFile);
  listInputsOfTheItem(itemId: string): Set<InputName>;
  listSiblingsOfTheItem(itemId: string): AbstractionItem[];
}
```

### The document extractor and the coverage report

```ts
// scripts/extract/document/DocumentOutline.mjs
export type PartForm = "heading" | "list item" | "table row" | "fenced block" | "paragraph";

export interface StatedPart {
  partId: string;       // the source path, the first line and the form, such as "orders-architecture.md:88:paragraph"
  form: PartForm;
  place: SourcePlace;
}

export interface ExtractorBatch {
  batchId: string;
  file: string;         // the batch file: the outline of the document and the numbered lines of its sections
  sectionItemIds: string[];
  statedPartIds: string[];
}

export class DocumentOutline {
  static readFromMarkdown(sourcePath: string): DocumentOutline;
  listDocumentTreeItems(): AbstractionItem[];   // the document item and 1 section item per heading
  listStatedParts(): StatedPart[];
  listExtractorBatches(maximumLines: number): ExtractorBatch[];
}

// the return of 1 extractor call, which the extract workflow writes
export interface ExtractorReturn {
  batchId: string;
  items: AbstractionItem[];     // design items and rule items with no owner, each field with its place
  leftOutParts: LeftOutPart[];  // only the stated parts the agent left out (D471)
}

export interface LeftOutPart {
  partId: string;
  reason: string;
}

// scripts/extract/document/CoverageReport.mjs
export type CoverageStatus = "entered" | "left out with a reason" | "left out with no reason" | "dropped by the quoted-name check";

export interface CoverageEntry {
  part: StatedPart;
  status: CoverageStatus;
  itemIds: string[];            // the kept items whose places cover the lines of the part
  reason?: string;
}

export interface EmptyLookup {
  itemId: string;
  lookup: "parent" | "user" | "decision index";
  name: string;
}

export class CoverageReport {
  constructor(statedParts: StatedPart[], keptItems: AbstractionItem[], leftOutParts: LeftOutPart[], failedFields: FailedItemField[], emptyLookups: EmptyLookup[]);
  listCoverageEntries(): CoverageEntry[];   // "entered" only where a kept item cites the lines of the part
  countPartsByStatus(): Map<CoverageStatus, number>;
  formatCoverageMarkdown(): string;
}
```

### The other ways in

```ts
// scripts/extract/shape/ShapeModelItems.mjs
export function buildItemsFileFromTheShapeModel(shapeModel: object): ItemsFile;

// scripts/extract/codeRun/CodeRunItems.mjs, read only on a prepared run folder of the code review
export function buildItemsFileFromTheCodeRun(codeRunFolder: string): ItemsFile;
```

### The check record

The judge file `agents/abstraction-review/judge-prediction-failure.md`: the frontmatter holds only the agent fields, and the data lines of check P1 stand in the body beside the text of the check (D470). The form of the data lines and the heading they stand under are PROPOSED.

```markdown
---
name: abstraction-review-judge-prediction-failure
description: "Internal to the Laminar review of any abstraction: judges 1 abstraction for a prediction failure."
model: sonnet
effort: low
omitClaudeMd: true
tools: [Read]
---

## How to work

### P1: the name against what the item holds or does

- Check: P1
- Failure: Prediction Failure
- Tier: book
- Needs all: name
- Needs any: contents, partialContents, boundary
- Partial contents: judge
- Unit: item
- Kinds: any
- Question: "Does my prediction from the name match what happens inside?"
- Guide: "Before you write the contents of a named part, write what its name predicts, and check that the contents do exactly that." (the review's own procedure)

1. Write what the name predicts before you read what the item holds or does.
...
```

The `Guide` sentence above is a draft of E07, the review's own procedure (D58) and no sentence of the book, and it passes the guide A/B before it ships; the `Question` is the book's own sentence, as the verifier body quotes it today. The other 5 headings of the body take the generic form of D466.

```ts
// scripts/checks/CheckRecords.mjs
export interface NeededInputs {
  all: InputName[];
  any: InputName[];
}

export type CheckTier = "book" | "narrower";

export interface CheckRecord {
  checkId: string;         // a failure marker and a number, such as "P1" (D462)
  failure: string;
  tier: CheckTier;
  needs: NeededInputs;
  partialContents: "judge" | "skip";
  unit: "item" | "children";
  kinds: "any" | ItemKind[];
  question: string;
  guide: string;
  agentName: string;
  model: string;           // from the frontmatter of the judge file; the plan alone passes it on (D470)
  agentFile: string;
}

export class CheckRecords {
  static readFromTheJudgeBodies(agentsFolder: string): CheckRecords;
  listRecords(): CheckRecord[];
  findRecordByCheckId(checkId: string): CheckRecord | undefined;
  readRulesSectionOfTheJudge(checkId: string): string;  // the section the merge cuts for the refuter and the verifier
}
```

### The match, the narrowings, the judge plan and the cost plan

```ts
// scripts/plan/JudgeMatch.mjs
export class JudgeMatch {
  constructor(records: CheckRecords, itemInputs: ItemInputs, itemsFile: ItemsFile, narrowings: ScopeNarrowing[]);
  isReachedByTheCheck(item: AbstractionItem, record: CheckRecord): boolean;
  listItemsReachedByTheCheck(checkId: string): AbstractionItem[];
  listChecksThatReachTheItem(itemId: string): CheckRecord[];
  listItemsLeftOutByANarrowing(): NarrowedItem[];
}

// scripts/plan/ProjectNarrowings.mjs
export interface ScopeNarrowing {
  checkId: string;
  kinds: ItemKind[];       // never empty
  itemNames: string[];     // the names the line lists, or empty where it names a prefix
  itemIdPrefix: string;    // a prefix below the root of a tree, or empty where it lists names
  conventionsFile: string;
  line: string;
}

export interface NarrowedItem {
  itemId: string;
  checkId: string;
  conventionsFile: string;
  conventionsLine: string;
}

export function readScopeNarrowings(projectRoot: string, sourcePath: string): ScopeNarrowing[];  // refuses a line that covers every item
export function findNarrowingThatLeavesOutTheItem(item: AbstractionItem, checkId: string, narrowings: ScopeNarrowing[]): ScopeNarrowing | undefined;

// scripts/plan/JudgePlan.mjs
export interface JudgeCall {
  callId: string;
  checkId: string;
  agentName: string;
  model: string;         // the plan alone sets it; the workflow keeps no defaults map (D470)
  itemIds: string[];     // 1 item, the children of 1 parent, or the leaf items of 1 parent
  parentId?: string;
  judgeFile: string;     // the item text with only the inputs the check needs, and the cited source lines
}

export interface PlanFilter {
  checkIds: string[];        // --checks
  itemIdPrefixes: string[];  // --items-under
}

export interface JudgePlan {
  version: 1;
  planFingerprint: string;
  filter: PlanFilter;
  calls: JudgeCall[];
  leftOutByANarrowing: NarrowedItem[];
  stageCosts: StageCost[];
}

export function buildJudgePlan(itemsFile: ItemsFile, records: CheckRecords, narrowings: ScopeNarrowing[], filter: PlanFilter): JudgePlan;

// scripts/plan/TokenPrices.mjs, the 3 rows copied from the code review; a test keeps them equal (D470)
export const DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP: Readonly<Record<"opus" | "sonnet" | "haiku", TokenPrices>>;

export interface TokenPrices {
  model: string;
  input: number;
  cacheWrite: number;
  cacheRead: number;
  output: number;
}

// scripts/plan/CostPlan.mjs
export type Stage = "extract" | "judge" | "refute" | "verify";

export interface CallAverages {
  newTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
}

export interface StageCost {
  stage: Stage;
  calls: number;
  dollars: number;
  model: string;
}

export function estimateStageCosts(plan: JudgePlan, averagesByCheckIdMap: Map<string, CallAverages>): StageCost[];
export function formatCostLine(stageCosts: StageCost[], filter: PlanFilter): string;  // says filtered only where the filter is not empty
```

### The possible finding, the merge and the verdicts

```ts
// scripts/merge/PossibleFindings.mjs
export type Confidence = "high" | "moderate" | "low";

export interface QuotedPlace {
  source: string;
  fromLine: number;
  toLine: number;
  text: string;
}

// what 1 judge call returns for each finding; the workflow schema refuses any other key (AD-12)
export interface PossibleFinding {
  callId: string;
  itemId: string;
  checkId: string;
  failure: string;
  claim: string;               // 1 sentence of what the reader meets, never a fix
  places: QuotedPlace[];
  prediction?: string;         // a prediction finding
  found?: string;
  belongingAnswers?: string[]; // a belonging finding, 1 line per part
  confidence: Confidence;
}

export type DropReason = "returns of another plan" | "place outside the item and its inputs" | "quoted text not in the source";

export interface DroppedPossibleFinding {
  possibleFinding: PossibleFinding;
  reason: DropReason;
}

export interface NumberedPossibleFinding extends PossibleFinding {
  number: number;
}

export interface MergeResult {
  numbered: NumberedPossibleFinding[];
  dropped: DroppedPossibleFinding[];
  refuteFiles: string[];
}

export function mergePossibleFindings(runFolder: string): MergeResult;

// the verify workflow returns
export interface Refutation {
  number: number;
  answer: "refuted" | "not refuted";
  line: string;
  rule: string;
  reason: string;
}

export interface Verdict {
  number: number;
  decision: "keep" | "lower" | "combine" | "reject";  // lower or reject where the claim proposes a fix (D471)
  fact: string;
  confidence?: Confidence;
  combinedNumbers?: number[];
}
```

### The result a caller reads

```ts
// scripts/render/ReviewResult.mjs
export interface Finding {
  itemId: string;
  itemPath: string;       // the names from the root, such as "Order service / Order / discountValue"
  failure: string;
  checkId: string;
  claim: string;
  places: QuotedPlace[];
  confidence: Confidence;
}

export interface ReviewResult {
  version: 1;
  source: string;
  findings: Finding[];
  leftOutByANarrowing: NarrowedItem[];
  coverage: { entered: number; leftOutWithAReason: number; leftOutWithNoReason: number; droppedByTheCheck: number };
  stageCosts: StageCost[];
}

export function renderReviewResult(runFolder: string): ReviewResult;  // writes report.md and findings.json
```

### The commands a session runs

```bash
node "<skill>/scripts/runAbstractionReview.mjs" outline --run "<run>" --source "<document.md>"
# workflow abstraction-review-extract: 1 extractor agent per batch
node "<skill>/scripts/runAbstractionReview.mjs" items --run "<run>"
# or, for a structured source: items --run "<run>" --items "<items.json>" | --shape "<shape.json>" | --from-code-run "<code review run>"
node "<skill>/scripts/runAbstractionReview.mjs" plan --run "<run>" [--checks <id,...>] [--items-under <prefix,...>]
# the cost check: the user decides
# workflow abstraction-review-judge
node "<skill>/scripts/runAbstractionReview.mjs" merge --run "<run>"
# workflow abstraction-review-verify
node "<skill>/scripts/runAbstractionReview.mjs" render --run "<run>"
```

## Cost model

The basis. Every number below is computed from the measured averages and the price table in `plugins/laminar/skills/review/scripts/review/prepare/agents/CostPlan.mjs`, whose 3 rows the new engine copies (D470), where new tokens count at the cache write price: Sonnet $2.5 per million new tokens, $10 per million output tokens, $0.1 per million cache reads; Opus $5, $20 and $0.2. The trial numbers of the PRD, about $0.025 a judge call and $6.44 for trial 2, are plan estimates that leave out the verify stage (OQ-14), so they are the bounds the measure is read against, not the basis of the estimate.

Per call:

| Call | New tokens | Output | Cache read | Dollars | Source |
|---|---|---|---|---|---|
| code method judge, Sonnet | 3,460 | 470 | 21,130 | about $0.0155 | measured |
| generic judge, Sonnet | about 3,000 | about 450 | about 15,500 | about $0.0136 | estimate: a body of about 1,000 words in place of about 5,000 lowers the cache read only |
| generic judge, Haiku | same | same | same | about $0.0007 | estimate, after OKR-9 |
| refuter, Sonnet | 8,320 | 730 | 11,030 | about $0.0292 | measured fit |
| verifier, Opus, per item | 9,660 | 950 | 18,740 | about $0.071 | measured fit |
| extractor, Sonnet, per batch | about 8,000 | about 3,000 | about 10,000 | about $0.05 | estimate |

The table counts all new tokens at the cache write price, so it is a little high: `estimateDollarsOfACall` subtracts the output first, which gives about $0.0143 for the method judge, $0.0274 for the refuter and $0.066 for the Opus verifier. 1 finding from this table: a smaller body barely lowers the cost of a call, because the body sits in the cached prompt; it lowers variance (D335). The cost of a run follows the number of calls, so AD-8 (leaf items of 1 parent share 1 call, parent-level calls for the checks of the children, no call where the inputs are missing, no call on a bare name by D463) and AD-9 (no screen) are the cost levers, and Haiku is the large lever later.

Per run, for 1 architecture document of about the size of the trial document, about 150 items, at 0.2 possible findings per judge call and 25% refuted (`REFUTED_SHARE`):

| Run | Judge calls | Judge | Refute | Verify | Extract | Total | Against the bounds |
|---|---|---|---|---|---|---|---|
| E01, check P1 only | about 70 | about $0.95 | 14 calls, about $0.41 | about 4 items, about $0.28 | about 10 batches, about $0.50 | about $2.15 | under $4 (Good) |
| First release, 5 judges | about 260 | about $3.54 | 52 calls, about $1.52 | about 10 items, about $0.71 | about $0.50 | about $6.27 | under $6.44 (Passable), over $4 (Good) |
| First release, judges on Haiku where OKR-9 passes for half | about 260 | about $1.86 | about $1.52 | about $0.71 | about $0.50 | about $4.59 | near Good |

3 things push the run above these estimates: a section or document item carries a whole section as contents, far above 3,000 new tokens a call; the extractor output, items with nested places, and its thinking tokens cost $10 per million, so the $0.50 of 10 batches is likely low by about 2 times; and the cost leaves out the session that runs the review.

Per planted failure kept, on the eval documents: the measure of E01 and E04 is the cost per run divided by the planted failures it keeps, read against the cost per run, because the eval documents hold few planted failures by design and a more precise review raises the cost per kept finding there. OKR-6 is read on the eval documents as the cost per planted failure kept (D475); the cost per kept finding is read on real use only, outside the OKRs. As a bound from trial 2, which kept about 0.17 findings a judge call, the first release keeps about 44 findings for about $6.27, about $0.14 a kept finding. `[ASSUMPTION: the generic judges keep findings at the yield of trial 2; E01 measures the yield of 1 check first.]`

What a reader of the table must know: the call counts are estimates from the item counts of trial 2 and the matching of AD-8, and E01 replaces each with a measure. Where E01 measures a cost per planted failure kept that is too high for check P1 alone, the levers in order are: an item filter as D46 has for code (a field whose name only restates its type reaches no judge), a lower batch limit for the extractor, and then the Haiku test of OKR-9.

## The thin slice E01

The first buildable unit is 1 check end to end, P1, so the extraction and the invented names are measured with 1 judge before 5 judges multiply the cost. The thin slice runs no screen, verifies on Opus, carries no fix field and reports coverage by script (D471).

The stories of E01, in build order. The eval documents come first and on their own, so neither the item model nor the extractor is tuned to them. Hand-written items files test the match, the judge and the verifier apart from the extractor, at no model cost, so a judge miss is never mixed with an extraction miss. The paid extraction runs once, end to end, at the end.

| Story | What | Checked by |
|---|---|---|
| 1 | The eval documents of a shop, written in the templates of the BMad architect, at least 1 per template, with planted prediction failures, the forms the book calls simple, a held-out part that no tuning reads, and their expected and forbidden lines (D467) | a review of the planted failures against the book; the held-out part named in the case files |
| 2 | The item form, `ItemsCheck`, `ItemIds`, `ItemInputs`, `item-model.md`, and hand-written `items.json` fixtures of parts of the eval documents | unit tests at no model cost |
| 3 | The rules of form for the generic judge folder (D466), the check record reader, and `judge-prediction-failure.md` with the data lines of P1 and its wording-test record | the checklist |
| 4 | `JudgeMatch`, `ProjectNarrowings`, `buildJudgePlan`, `TokenPrices` with its equality test, the cost plan with every stage | the test of the items each check reaches on each fixture, at no model cost |
| 5 | The judge workflow, a thin layer that starts the calls, checks the schema and resumes (D472) | a fake run of the workflow, which also tries that the schema refuses an unknown key |
| 6 | The merge and the refute and verify files | unit tests on fixture returns |
| 7 | The generic refuter, the generic verifier on Opus with its rule against a fix in the claim, the verify workflow, the ruled sentences shared with the code bodies | the checklist; a fake run of the workflow on the refute files of story 6 |
| 8 | The render, `report.md` and `findings.json` | unit tests |
| 9 | The document grader and the integrity pass: a case form for documents, a grader that reads `findings.json` by item id and place against the expected and forbidden lines, the integrity pass that each expected line is live for a check that can raise it, and the cost read from the transcripts | unit tests on hand-made reports; the skill `run-eval` names the steps |
| 10 | `DocumentOutline`, the extractor body, the extract workflow, the quoted-name check, the thin coverage report derived by script (D471) | unit tests of the outline, the check and the coverage; a fake run of the workflow |
| 11 | 1 paid extraction of each eval document, end to end through the verify stage, graded by story 9 | the graded run and its measured cost per stage |
| 12 | `buildItemsFileFromTheCodeRun` and the migration test, after the story that sorts the rules of today's code judges into layers (D464) | below |

The migration test. For each eval case of the code review whose `judges.txt` names `judge-simplicity-method` and whose `expected.md` names Prediction Failure, the test runs the code review's own `extract` and `prepare` unchanged, converts the prepared method abstractions into items of kind `operation` (name, signature as `boundary`, body as `contentsText`, class as parent, the other methods as siblings), and runs `JudgeMatch` at no model cost, which shows that AD-2 holds for code. The paid half runs check P1 with the generic refuter and verifier and grades only the Prediction Failure lines of laminar-layer rules, expected and forbidden; a line of a code-convention rule, such as a boolean argument or a literal in a condition, is no miss of the generic review (D464). The command that lists the cases is `grep -l simplicity-method plugins/laminar/evals/review/*/judges.txt | xargs -n1 dirname | while read d; do grep -q "Prediction Failure" "$d/expected.md" && echo "$d"; done`. Each miss is classed by what the generic judge lacked, such as the call sites, which is the evidence for the judges bound to a kind of code after the first release (D432). The result is OKR-12. These cases are never used to tune the generic judge body, so they stay held out for the judge split (D335).

RULED by D476: E01 is done when 2 of 3 graded runs that read a held-out part no tuning reads, on the eval documents, keep the planted prediction failures after the verify stage, keep 0 findings on the simple forms and 0 findings on an invented name, show a coverage report with every stated part entered or left out with a reason, and record their measured cost per stage; and when the migration test records its share. The gate of 2 of 3 runs follows OKR-8 Passable and NFR3, which expects flaky cases.

The paid runs of E01, as estimates for the go of the person who runs the session (INV-12), about $25–40 in all: the graded runs of the eval documents, about $1 each by the cost model for small documents, 1 per architect template, whose count `uv run _bmad/scripts/list_templates.py --libraries-of <bmad-facilitate folder> --project-root . --root <skills folder> --agent bmad-agent-architect --brief` gives; 2 more runs of each for the gate of 2 of 3; the held-out runs; the development reruns while the bodies are tuned; the wording-test record or A/B that each new body needs by `.claude/rules/agent-bodies.md`, section 14, for the judge, the extractor, the refuter and the verifier; the paid half of the migration test, about $5; the Opus verifier, about 13% of each run. Each run asks its own go by `.claude/rules/session-work.md`, section 3.

## Consistency conventions

| Concern | Convention |
|---|---|
| JSON keys | camelCase, as the code review writes them |
| A file of the run folder | `outline.json`, `extractor-returns/`, `items.json`, `coverage.json`, `coverage.md`, `judge-plan.json`, `judge-returns/`, `merge.json`, `refute/`, `verify/`, `findings.json`, `report.md` |
| A place | a source path, a heading and a line range, `fromLine` and `toLine`, 1-based and inclusive |
| An item id | AD-4 |
| A check id | a short marker of its cognitive failure and a number, such as P1 and U1, never renamed, never used again after retirement (D462) |
| A check record | a block of data lines in the judge body beside its check, never in the frontmatter, never repeated in a script (D470) |
| The model of a call | set by the run plan alone (D470) |
| An agent name | `abstraction-review-<role>`, such as `abstraction-review-judge-prediction-failure` |
| A version field | `version: 1` in every JSON file a caller reads; a step stops on another value |
| Text from the source | word for word in `name`, `StatedText.text` and `QuotedPlace.text`; no field holds a word the source does not hold, except the claim and the fields of a finding |
| Script methods | names start with a verb and say what they return, by the skill `code-style` of the plugin laminar |
| New words | each gets its row in the vocabulary of the checklist before a shipped file uses it, such as Abstraction item, stated part, check record, scope narrowing, laminar rule, code convention and each item kind |

## Stack

| Name | Version |
|---|---|
| Node | 22 or later, as `AGENTS.md` requires; no new package |
| Claude Code | 2.1.277 or later, as `AGENTS.md` requires; the workflows need its Workflow tool, as a thin layer (D472) |
| BMad Method | 7.2.1, as installed, for the hook spike and the templates of the eval documents |

No new library is added. The markdown outline is a line reader of headings, lists, tables and fences, as the code review reads source lines today.

## Structural seed and operations

The new files stand in the folder tree of [Design paradigm and boundaries](#design-paradigm-and-boundaries). The run folder stands outside the reviewed tree, as the code review's does. The operational rails are the spending limits of `.claude/rules/session-work.md`, section 3, the cost check before the judge workflow, the measured cost of each graded run by the skill `run-eval`, and the checklist before every stage of a change. Real architecture documents of a project enter only its private measurement set, never the eval documents (D467).

```mermaid
erDiagram
  ITEMS_FILE ||--|{ ABSTRACTION_ITEM : holds
  ABSTRACTION_ITEM ||--o{ ABSTRACTION_ITEM : "parent of"
  ABSTRACTION_ITEM ||--|{ SOURCE_PLACE : "stated at"
  JUDGE_BODY ||--|{ CHECK_RECORD : "holds the data lines of"
  CHECK_RECORD ||--o{ JUDGE_CALL : "reaches items through"
  SCOPE_NARROWING }o--|| CHECK_RECORD : "narrows"
  JUDGE_CALL }o--|{ ABSTRACTION_ITEM : judges
  JUDGE_CALL ||--o{ POSSIBLE_FINDING : returns
  POSSIBLE_FINDING ||--o| VERDICT : "ruled by"
  POSSIBLE_FINDING ||--o| FINDING : "kept as"
  STATED_PART ||--o{ ABSTRACTION_ITEM : "entered as"
```

## Contract index

| Contract | Status | Owning epic | Canonical path |
|---|---|---|---|
| Abstraction item, `items.json` | PROPOSED; the rule with no owner RULED (D469) | E01 | `plugins/laminar/skills/abstraction-review/item-model.md` |
| Check record, the data lines in the judge body | RULED (D462, D470); the form of the lines left to the builder (D476) | E01 | `plugins/laminar/agents/abstraction-review/judge-*.md` |
| Input names and what gives each | PROPOSED; the needs of P1 RULED (D463) | E01, grown by E03 and E08 | `plugins/laminar/skills/abstraction-review/scripts/items/ItemInputs.mjs` |
| Coverage report | RULED in E01 (D471) | E01 thin, E02 full | `coverage.json` of the run folder |
| Possible finding, the judge output schema | RULED: no fix field (D471) | E01 | `plugins/laminar/workflows/abstraction-review-judge.js` |
| Refute and verify files, refutation and verdict | PROPOSED | E01 | `plugins/laminar/workflows/abstraction-review-verify.js` |
| `findings.json` | PROPOSED | E01, exposed by E05 | `plugins/laminar/skills/abstraction-review/reference.md` |
| The `Narrows:` line of a project convention | RULED in scope (D465); the line form left to the builder (D476) | E01, used by E02 | `plugins/laminar/skills/abstraction-review/reference.md` |
| The token price rows and their equality test | RULED (D470) | E01 | `plugins/laminar/skills/abstraction-review/scripts/plan/TokenPrices.mjs` |
| The BMad hook entries | spike | E06 | `plugins/laminar/skills/abstraction-review/reference.md`, as text to paste |

## Capability map

| Epic | Capability | Location | Governing decisions |
|---|---|---|---|
| E01 | thin slice, check P1 end to end, document grader, migration test | `skills/abstraction-review/`, `agents/abstraction-review/`, 3 workflows, `evals/abstraction-review/` | AD-1 to AD-13, AD-17 to AD-19, AD-21 |
| E02 | full extraction, change marks, coverage, narrowings | `scripts/extract/` | AD-3, AD-4, AD-5, AD-6 |
| E03 | Incomplete Mental Model, Working Memory Overload, Compression Failure with its own gate, Unnamed Part Failure | `agents/abstraction-review/judge-*.md`, `decisionIndex` in `ItemInputs` | AD-7, AD-8, AD-9, AD-10, AD-11, AD-18, AD-21 |
| E04 | more eval documents in the templates of the BMad architect, 1 plan outside software | `plugins/laminar/evals/abstraction-review/` | AD-17, D467 |
| E05 | the review skill, its interface and trigger | `skills/abstraction-review/SKILL.md`, `reference.md` | AD-14 |
| E06 | the BMad hook spike | the `_bmad/custom/` of a project; text in `reference.md` | AD-15 |
| E07 | the guide `abstraction-guide` and its A/B | `skills/abstraction-guide/SKILL.md` | AD-16 |
| E08 | system-scale rules: correctness and performance checks on abstractions of software at any scale | new records; a `Screen` line where a presence question pays | AD-8, AD-9, AD-20 |

## Explicitly deferred decisions

| Deferred | Owner | Trigger to revisit |
|---|---|---|
| The `Needs`, `Unit` and procedure of the checks of E03, beyond the input names fixed here | E03 | the start of each judge's story |
| Whether 2 checks of 1 failure share 1 judge body | E03 | the second check of a failure |
| The cheap gate of the Compression Failure check (D471) | E03 | the start of its story |
| How the Incomplete Mental Model judge reads the decision index of both trees: 1 call per rule item with the index of every other rule item, or another unit | E03 | the first eval document with 1 rule in 3 places |
| The sorting of the rules of today's code judges into the 3 layers (D464) | its own story | before the paid half of the migration test |
| The code-only stages of the code review in the generic engine: the I/O screen, the test plan, covered paths, SARIF, the decided input | the judge split of the initiative one-shot | the migration of the first code judge (D429, D474) |
| A screen for the rules of E08 | E08 | a rule whose presence question empties calls, measured |
| How a check of E08 tells an abstraction of software from another (AD-20) | E08 | its first record |
| Whether to drop the Workflow tool for another runner (D472) | backlog | a host without the Workflow tool that must run the review |
| The codebase as a source of the current contents of a modified part | backlog 50 | after the item form ships |
| Topic slices of the guide | E07 | the core misses a planted failure of 1 topic in the A/B |
| A Haiku extractor | E02 | the quoted-name check drop rate of the Sonnet extractor is known |
| How a writer records a reason against a finding of a document | the maintainer (OQ-11) | E05 |

## Disagreements with the PRD

None remain open. D475 settles the first 5 items below, and the rulings named on each line settle the rest, so the PRD follows the rulings.

Settled by a ruling, so the PRD follows the ruling:

- An item stores no siblings, which come from its parent, and a check still declares `siblings` as an input (D475, AD-2).
- The $4 Good band of OKR-7 is read as a target, and a first release on Sonnet lands at Passable (D475).
- The sentences that both refuter and verifier pairs share stand word for word in both, and the checklist reports a difference (D475, AD-10).
- OKR-6 is the cost per planted failure kept, kept on the eval documents (D475, AD-17).
- 2 writers of 1 table is judged as Incomplete Mental Model, never as a check of a single owner (D475, AD-21).
- The migration test runs no call-site judge and counts only laminar-layer rules (D464); OKR-12 and E01 drop "with a call-site judge".
- The thin coverage report stands in E01 (D471).
- The check record is a block of data lines in the judge body, not a record beside the judge (D470, FR19).
- The thin slice runs no screen (D471).
- The PRD drops its claim that the book limits prevention, tests, hidden dependencies and waste to code (D468).
- NFR5 accepts the Workflow tool as a thin layer that only starts the calls, checks the schemas and resumes (D472); dropping it is a backlog question.
- The 2 skills are `abstraction-review` and `abstraction-guide` (D473).
- The gate of E01 is 2 of 3 graded runs that read a held-out part no tuning reads, and the builder of its story fixes the form of the data lines of a check record (AD-7) and of the `Narrows:` line (AD-13) within D470 and D465 and writes it into the story (D476).

## Open questions

What stays for the maintainer to rule:

- Whether a check id also carries a marker of the scale or kind it judges (D462).
- Whether `.claude/rules/authority.md`, section 9, names the narrowing of D465.
- OQ-11: how a writer records a reason against a finding of a document; `findings.json` keys each finding by check id and item id, so a decided input as D273 describes can match it.
- OQ-12, OQ-13 and OQ-14, as the PRD lists them, now with the cost estimate of this document.
- Each AD or part of an AD marked PROPOSED; the rulings go into the decisions record in the same turn.
- The spike of AD-15 needs a ruling before this repository adds a hook entry to its own `_bmad/custom/`, by `AGENTS.md`, *Subagents, plans and records*.

## Calls made with no person present

- The template is `arch-spine`, the template the architect gives for an initiative whose epics share contracts; the caller named an epic tech design or a solution design as the kind, and `arch-epic` holds 1 epic while this design binds E01 to E08. From the solution design it takes 1 part: each decision names the options it rejected.
- The engine of `bmad-facilitate` was not run, for the first draft or for this update: the caller fixed the output path and every topic, no person was present to answer its questions, and its finalize reviewers start subagents, which a subagent does not start. The template's sections and its done-when list were followed by hand.
- The template says to leave field lists and payloads to the epic tech design; the caller asked for every type and every public signature, so they stand in [Contracts the caller sees](#contracts-the-caller-sees) and bind E01 only. The judges of E03 get no invented schema (deferred).
- The update of 2026-12-16 applies the rulings D462 to D476 and marks each AD RULED where a ruling settles it. It also applies the factual corrections of an independent critique that no ruling contradicts: the cost-plan module is not neutral; the code screen also gates Leaked Details; the order of the E01 stories; the spend of about $25–40; the cost per planted failure kept on the eval documents; the method-judge cases never tune the generic judge; the arithmetic of the per-call table; the untried refusal of an unknown key by the workflow schema.
- Where a ruling fixes the place of a fact and not its form, such as the data lines of D470 and the narrowing of D465, the form shown here is PROPOSED.
- The narrowing moves from the merge to the plan, so a narrowed item costs no call; this is PROPOSED and follows from D465, which leaves the narrowed scope out of the check.
- The consumer session is not named; no project word, name or code stands in this file.
- The guide sentence of the first record is a draft, marked as the review's own procedure, because the guide is gated by the A/B of E07.
- Every quote of the book here is a sentence that a shipped agent body already quotes and the quote check passes today.
