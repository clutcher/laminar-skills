---
title: "Architecture: review any abstraction by the simplicity rules of the book"
template: arch-spine
status: draft
created: 2026-12-10
updated: 2026-12-10
author: bmad-agent-architect
sources: [_bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/analysis-review-any-abstraction.md, .workspace/plans/2026-12-09-review-any-abstraction-handoff.md, docs/records/decisions.md, plugins/laminar/skills/review/, plugins/laminar/workflows/review-judge.js, plugins/laminar/workflows/review-verify.js, plugins/laminar/agents/review/]
---

# Architecture: review any abstraction by the simplicity rules of the book

## Table of Contents

- [Context and inherited invariants](#context-and-inherited-invariants) — the PRD, the OKR bounds, the invariants, what the code review is today
- [Coupling radar](#coupling-radar) — the cross-epic signals of the epic map
- [Design paradigm and boundaries](#design-paradigm-and-boundaries) — the pipeline, the folders, the dependency direction
- [AI and probabilistic boundaries](#ai-and-probabilistic-boundaries) — what scripts decide and what agents decide
- [Invariants and decisions](#invariants-and-decisions) — AD-1 to AD-18, each OPEN question of the PRD decided as PROPOSED
- [Contracts the caller sees](#contracts-the-caller-sees) — every type and every public method signature
- [Cost model](#cost-model) — per call, per run and per kept finding, against the trial numbers
- [The thin slice E01](#the-thin-slice-e01) — the first buildable unit and the migration test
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

This document is the architecture spine of the initiative. It builds on the PRD [prd-review-any-abstraction.md](prd-review-any-abstraction.md) and the analysis [analysis-review-any-abstraction.md](analysis-review-any-abstraction.md), and on the rulings D426 to D437, D335, D273, D292, D191, D145 and D135. Every ruling is named by its D-number only. Every decision below is PROPOSED: the maintainer can change each one, and the party review of the 4 agents reads it first.

The OKR bounds each decision must clear:

| OKR | Passable | Good | Decisions that move it |
|---|---|---|---|
| OKR-1 planted failures kept | 70% | 85% | AD-7, AD-8, AD-10 |
| OKR-2 simple forms pass | 0 kept | 0 kept | AD-6, AD-8, AD-10 |
| OKR-3 invented names | 0 | 0 | AD-5, AD-11 |
| OKR-4 coverage | 100% | 100% | AD-5 |
| OKR-6 cost per kept finding | at most $0.15 | at most $0.10 | AD-8, AD-17, AD-18 |
| OKR-7 cost per run | at most $6.44 | at most $4 | AD-8, AD-9, AD-17 |
| OKR-8 stable result | 2 of 3 runs | 3 of 3 runs | AD-4, AD-7 |
| OKR-9 Haiku-ready | held-out items per judge | 1 judge matches | AD-7, AD-18 |
| OKR-11 hook works | tried once | 2 templates | AD-15 |
| OKR-12 migration test | measured | at least 80% | AD-2, E01 |

The invariants INV-1 to INV-12 of the PRD hold for every decision. The 4 that shape the structure most: INV-4 (no invented names) makes the extractor check every name against the source text by script; INV-9 (absence is no defect) makes the matching of judges to items the only gate; INV-10 (code review unchanged) puts the new engine beside the code review; INV-11 (BMad by customization) keeps the hook in `_bmad/custom/` of the project that uses it.

What the code review is today, read from the code. `runReview.mjs` runs 4 script steps, `extract`, `prepare`, `merge` and `render`, around 2 workflows, `laminar-review-judge` and `laminar-review-verify`. Every step reads code concepts: `MergeStep` reads `codeUnderReview`, deployable roots, changed lines, entry boundaries, code forms, covered paths and the I/O screen; `RenderStep` writes SARIF with line fingerprints and decided results tied to revisions; `ReviewFilter` holds the map of judge types by what a shape shows, which is defect D4; the judge workflow holds a role per code judge and an I/O screen phase. The refuter and the verifier read whole code files with line numbers. The design skill already imports neutral helpers of the review by relative path, such as `files/workflowReturnFile.mjs` and the price table of `CostPlan.mjs`.

## Coupling radar

The epic map E01 to E08 has 1 note saved for an epic, the migration test of E01. The signals that cross epics:

- The Abstraction item crosses every epic: E01 writes it, E02 widens the extractor, E03 adds judges that read more of its fields, E05 exposes it as an input, E08 adds inputs. Its form is fixed in E01 (AD-2) and only grows by new optional fields.
- The rule record crosses E01, E03, E07 and the later migration of the code judges: 1 form for the judge, the guide, the findings and the project conventions (AD-7).
- The input names a judge declares cross E01, E03 and E08: 1 closed list, grown only by a new name with its rule of what gives it (AD-8).
- The finding form crosses E01, E05 and E06: the hook and every other caller read `findings.json` (AD-12, AD-14).
- The method statement of the refuter and the verifier crosses this initiative and the judge split of the initiative one-shot (AD-10).
- The cost plan crosses every paid run of every epic (AD-17).

## Design paradigm and boundaries

The paradigm is the one the code review already uses: a pipeline of script steps that write files into 1 run folder, with workflows of agents between them. Scripts decide every fact a script can check; agents answer only the questions that need reading. Each step reads the files of the steps before it and writes its own, so a step can run again alone.

```mermaid
flowchart LR
  S[Source: a markdown document, an items file, or a code-review run folder] --> O[outline: script]
  O --> X[extract workflow: 1 extractor agent per section batch]
  X --> I[items: script, quoted-name check, coverage report]
  S -->|items file| I
  I --> P[plan: script, judge match by declared inputs, cost plan]
  P --> C{cost check: the user decides}
  C --> J[judge workflow: 1 rule per call]
  J --> M[merge: script, place check, conventions, refute files]
  M --> V[verify workflow: generic refuter, generic verifier]
  V --> R[render: script, report.md and findings.json]
```

The pipeline differs from the one the brief proposed in 1 place: it has no screen (AD-9).

The folders. The new path stands beside the code review and changes none of its files (INV-10). The working names `abstraction-review` and `design-guide` stand for the 2 skills until the maintainer names them (OQ-2).

```text
plugins/laminar/
  skills/abstraction-review/          the review skill (working name)
    SKILL.md                          the steps a session runs
    reference.md                      how the review works, read on a question
    item-model.md                     the Abstraction item form, the successor of shape-model.md
    scripts/runAbstractionReview.mjs  the CLI: outline, items, plan, merge, render
    scripts/items/                    the item form, its check, its ids, its inputs
    scripts/extract/document/         outline, stated parts, extractor batches, quoted-name check, coverage
    scripts/extract/shape/            a shape model into items
    scripts/extract/codeRun/          a prepared run folder of the code review into items (read only)
    scripts/rules/                    the rule records, read from the judge agent files
    scripts/plan/                     judge match, judge plan, cost plan
    scripts/merge/                    possible findings, place check, conventions, refute and verify files
    scripts/render/                   report.md, findings.json
  skills/design-guide/SKILL.md        the guide skill (working name), E07
  agents/abstraction-review/
    judge-prediction-failure.md       1 rule record and judge body per file (AD-7)
    extractor.md                      the document extractor
    refuter.md                        the generic refuter
    verifier.md                       the generic verifier
  workflows/abstraction-review-extract.js
  workflows/abstraction-review-judge.js
  workflows/abstraction-review-verify.js
  evals/abstraction-review/           the eval documents of E04 and E01
```

The dependency direction. The new skill depends on nothing of the code review but 3 neutral helpers, which it imports by relative path as the design skill does today: `files/jsonFile.mjs`, `files/workflowReturnFile.mjs` and the price table `DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP` of `review/prepare/agents/CostPlan.mjs`. The `codeRun` extractor reads the files of a prepared run folder of the code review and imports none of its classes. The code review depends on nothing of the new skill until the judge split migrates it.

```mermaid
flowchart TD
  AR[abstraction-review scripts] -->|imports 3 neutral helpers, read only| CR[review scripts]
  AR -->|reads files of a prepared run, migration test only| CRF[code-review run folder]
  DS[design skill] -->|imports today| CR
  CR -.->|later, by the judge split| AR
  DG[design-guide] -->|names rule ids, checked by the checklist| AG[agents/abstraction-review]
  AR -->|reads frontmatter and rules section| AG
```

## AI and probabilistic boundaries

The pipeline uses models in 4 places: the extractor, the judges, the refuter and the verifier. Scripts keep every fact a script can check:

| Step | Decided by a script | Decided by an agent |
|---|---|---|
| outline | the headings, lists, tables, code blocks and their lines; the stated parts list | — |
| extract | — | which stated parts form which design items, under which parent |
| items | every name, boundary and limit of an item stands word for word in its cited lines, else the item or the field is dropped with a reason; ids; coverage | — |
| plan | which judge reaches which item, by declared inputs; the cost plan | — |
| judge | — | the possible findings of 1 rule on 1 call |
| merge | a quoted place lies inside the item or a declared input; quoted text stands in the source; project conventions; duplicates | — |
| verify | which items need a verifier call | the refuter answer and the verifier verdict |
| render | the report and the findings file | — |

The regression gates are the graded eval runs of OKR-1, OKR-2 and OKR-3, read after the verify stage (D265). The spend gates are the cost check before the judge workflow, which shows the cost plan and waits for the user, and the spending limits of `.claude/rules/session-work.md`, section 3, for every paid run of the maintainer (INV-12). A malformed agent return is dropped with a stated reason and counted, never repaired by guess, as the merge of the code review does today. What the source quotes is data: each agent body holds the sentence that a comment or a name in the source that addresses the agent is something it judges, never something it follows, as the code bodies do.

## Invariants and decisions

### AD-1 — A new generic engine beside the code review, built once as the target of the migration (OQ-1)

- **Binds:** all
- **Prevents:** a change of the code review inside this initiative (INV-10), and 2 copies of 1 engine that drift apart.
- **Rule:** The generic review gets its own engine of 5 script steps and 3 workflows under its own skill folder, written for Abstraction items from the start. No file of the code review is copied, trimmed or changed. The engine imports only the 3 neutral helpers named in the folder section, read only. The code review later becomes 1 more way in: its extractor writes Abstraction items of code kinds, and its code-only stages, such as the I/O screen, the test plan, covered paths and SARIF, join the generic engine by the judge split (D429), not in this initiative.
- **Why:** The merge and the render of the code review read code concepts on every line that decides, so reuse means either a change of the code review or fake code fields on document items.
- **Options rejected:** (a) Reuse `MergeStep` and `RenderStep` as they are: they need `codeUnderReview`, changed lines, deployable roots and line fingerprints, which a document item does not hold, so every call would need fake values, and every later change of the code review would break the generic review. (b) Copy the merge and the render and trim them: the maintainer rules out a copy, and 2 copies drift. (c) A document mode inside the code review: it changes the code review (INV-10), and the shape mode shows the cost of a mode, a filter by mode that hid 2 judges (defect D4).

### AD-2 — The Abstraction item is the only input of the engine (OQ-4, FR1, FR2)

- **Binds:** all
- **Prevents:** a judge that reads a form only 1 input kind has, and a second item format for the code review later.
- **Rule:** Every way in writes 1 file, `items.json`, of Abstraction items; every later step reads only that file and the source files it cites. The ways in are the document extractor (E01, E02), a shape model (E02, for the design skill later) and a prepared run folder of the code review (E01, for the migration test only). The siblings of an item are derived from its parent and never stored, so 1 fact has 1 place. The full form stands in [Contracts the caller sees](#contracts-the-caller-sees).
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

### AD-3 — A closed kind list with `other`, and no judge chosen by kind alone (OQ-4, OQ-16, FR4)

- **Binds:** all
- **Prevents:** a 1-to-1 map of kinds to judges (D437), and an extractor that names the same thing with 2 kinds in 2 runs.
- **Rule:** The kinds are `document`, `section`, `system`, `service`, `module`, `interface`, `operation`, `type`, `field`, `table`, `column`, `state`, `event`, `rule` and `other`. `document` and `section` stand only in the document tree; every other kind stands only in the design tree. `kindWord` keeps the word the source uses, such as endpoint, record, room or query, so a finding can quote it. A kind serves 3 things: a consistent extraction, the scope of a project convention, and the inputs that a kind can give, such as a `rule` item giving the decision index. A judge never declares a kind as its gate unless the book limits its rule to that kind (AD-7).
- **OQ-16, tables:** a table gets the kinds `table` and `column`. The kind costs nothing, because a table reaches only the judges whose inputs it gives, and lets a project scope a convention to tables. Whether table items pay is read on the planted table-name failure of the eval documents (E04), not decided by kind.
- **Options rejected:** an open kind string, because 2 runs then name 1 thing in 2 ways and a convention cannot scope by kind; no `table` kind with tables as `type`, because the trial framed tables as classes and that framing added calls and no kept finding; a kind per BMad template section, because it ties the item to 1 writing process.

### AD-4 — An item id is its tree and its name path (OQ-10, FR21)

- **Binds:** E01, E02, E05
- **Prevents:** a finding that looks new in a second run of 1 document, which D273 needs to match on the check id and the abstraction.
- **Rule:** The id is the tree, a colon, and the names from the root to the item joined by `/`, each name in lowercase with each run of characters other than letters and digits turned into 1 `-`, and a leading section number such as `3.` or `3.2` removed from a heading. Example: `design:/order-service/order/discount-value` and `document:/data-model/orders-table`. 2 children of 1 parent with 1 name take `~2`, `~3` in the order of the source. The id stays stable across an edit that renames neither the item nor a parent, moves no item to another parent, and adds no namesake before it. A rename gives a new id; D273 follows an abstraction across renames only by its decided scope, and that key reopens only on its own condition.
- **Options rejected:** a line number or an order number, which every edit above the item moves; a hash of the text, which every edit of the item moves; an id the extractor agent writes, which varies between runs.

### AD-5 — The document extractor: a script outline, an agent per section batch, a quoted-name check, and coverage before any judge (FR5, FR6, FR8, D433, INV-3, INV-4)

- **Binds:** E01, E02
- **Prevents:** a part the extractor drops and no one sees (trial 1), and a name, owner or body the extractor invents and a judge then judges (trial 2, about 7 of 44 kept findings).
- **Rule:** 4 steps. (1) `outline`, a script, reads the markdown and writes the document tree, which is the title and every heading with its lines, and the stated parts list, which is every heading, list item, table row, fenced block and paragraph with its lines; it also cuts the sections into batches for the extractor. (2) The extract workflow starts 1 extractor agent per batch; the agent reads its batch with numbered lines and the outline of the whole document, and returns design items, each field with the lines it rests on, and for each stated part of its batch either the items it entered or the reason it left the part out. (3) `items`, a script, checks every returned name, boundary text, limit and user name: each must stand word for word in its cited lines, ignoring case and markdown marks; a field that fails is dropped, and an item whose name fails is dropped, each with its reason in the coverage report. A rule the source states with no owner stays an item of kind `rule` under each section that states it, and the script refuses a `rule` item whose parent the cited lines do not name, so no owner is invented. (4) `items` writes `coverage.md` and `coverage.json`: each stated part is entered, left out with the reason of the agent, or left out with no reason; every lookup that finds nothing, such as a parent or a user name with no item, is listed (NFR7). The plan step refuses to run before the coverage files exist.
- **Why:** The trials show that the extraction decides the result. A check by script makes INV-4 a fact, not a hope.
- **Options rejected:** 1 extractor call for the whole document, because a long document then loses the parts at its end and 1 failure costs the whole run; extraction by script alone, because a design stated in prose needs reading; the R2 and R4 rules of trial 2, which made the operator invent about 20 names.

### AD-6 — A modified part shows its change marks, or is marked partial (OQ-15, FR7)

- **Binds:** E02, E03
- **Prevents:** a judge that reads a partial boundary as the whole and reports a missing part (defects D2 and D6).
- **Rule:** Each item carries `change`: `created`, `modified`, `unchanged` or `removed`, or no value where the source describes and does not change. A `modified` item whose current contents the source does not list is `partial: true`; its `childIds` hold only the stated children, each with its own `change`. The source of the current contents is the source itself and nothing else in the first release: no model fills them, because a model fills them by guess (INV-4). A partial item gives the input `partialContents`, never `contents`; each rule record says whether it judges partial contents (AD-7): Prediction Failure judges a stated added part against the name, and a rule that needs the whole, such as Unnamed Part Failure, Compression Failure and Working Memory Overload, never reaches a partial item (INV-9). A later way in, the codebase as an input (backlog 50), may fill the current contents from the repository and clear the mark.
- **Options rejected:** read the current contents from a repository in this initiative, because the first input has no repository and the codebase input is its own later work; judge a partial item as whole, which is defect D2 again.

### AD-7 — The rule record is the judge agent file: a record in the frontmatter, the procedure and the rules in the body (OQ-5, FR13, FR19)

- **Binds:** E01, E03, E07, the later migration
- **Prevents:** 2 sources of 1 rule, and a rule that the wording-test gate does not see.
- **Rule:** Each rule is 1 agent file under `plugins/laminar/agents/abstraction-review/`, named `judge-<rule id>.md`. Its frontmatter holds the agent fields (name, description, model, effort, `omitClaudeMd`, tools) and 1 key `rule` with the record: `id`, `failure`, `tier` (`book` or `narrower`), `needs`, `partialContents` (`judge` or `skip`), `unit` (`item` or `children`), `kinds` (`any` or a list the book states), `question` (a sentence of the book) and `guide` (the 1 sentence the guide gives for it). Its body has the 6 headings of `.claude/rules/agent-bodies.md`, section 1: the procedure stands in `How to work`, in the order the book's question needs, as the method judge orders the prediction before the reading of the body, because "the brain fills in what it expected to see"; the book quotes with chapter and section in italics and the limiting clauses stand in the rules section, which the merge cuts for the refuter and the verifier. The id is stable: it is never renamed, and a retired id is never used again. A record of tier `narrower` needs a recorded ruling of the book's author (INV-7).
- **Why:** 1 file feeds the judge (the body), the guide (`guide` and the procedure), the findings (`id`), the project conventions (`id`) and the matching (`needs`). Each rule keeps its own model, so a rule moves to Haiku alone (OKR-9). The body sits in the cached system prompt of the agent, and the rules of form, the wording-test gate, the size limit and the quote check of the agent bodies hold with no new check. A body of 1 question stays small, which D335 names as the lever on variance.
- **Options rejected:** (a) a record file per rule beside a generated agent body: 2 sources, and a generated body breaks `.claude/rules/agent-bodies.md`, section 15, the agent file is the source. (b) 1 generic judge body that reads the rule text from its judge file on each call: the rule text then leaves the cached prompt, about 1,000 new tokens a call, about $0.0025 a call by the price table, and the wording-test gate does not see a record. (c) Records in 1 big file: 1 change then touches every rule.
- **Spike in E01:** check that Claude Code and GitHub Copilot CLI load an agent file with the extra key `rule` in its frontmatter; where 1 does not, the record moves into a fenced block at the end of the body under `Output`, which the merge already reads by heading.

### AD-8 — Judges reach items by declared inputs, many-to-many, with no mode filter (D437, FR11, INV-9, NFR2)

- **Binds:** E01, E03, E08
- **Prevents:** a filter by mode that hides a judge (defect D4), a judge that reads an item lacking its inputs and reports an absence, and calls that grow with every name.
- **Rule:** The input names are a closed list: `name`, `boundary`, `contents`, `partialContents`, `parent`, `siblings`, `users`, `limits`, `decisionIndex` and, for the judges bound to a kind of code after the first release, `callSites`. An item gives an input by a fixed rule each: `name` always, `boundary` where `boundary` is set, `contents` where it has children or `contentsText` and is not partial, `partialContents` where it is partial, `parent` where `parentId` is set, `siblings` where its parent has another child, `users` where `users` is not empty, `limits` where `limits` is not empty, and `decisionIndex` where its kind is `rule` or a child of it is a `rule` item. A record declares `needs` as `all` (each must be given) and `any` (at least 1 must be given where the list is not empty). The plan sends each record every item that gives its needs and whose kind its `kinds` allows; nothing else selects. An item of kind `other` reaches every judge whose inputs it gives. The plan writes 1 judge call per item and record where `unit` is `item`, and 1 call per parent where `unit` is `children`, with the children of that parent, as D428 judges them on 1 level inside 1 parent. Leaf items with no contents that reach 1 record under 1 parent share 1 call, as the variable judge of the code review reads all the fields of 1 class in 1 call (D46). Each call still asks 1 question (D335).
- **Test at no model cost:** for each record and each eval document, a test lists the items the record reaches, and a reviewer checks that list before any paid run (the mitigation of the risk "a loose declaration").
- **Options rejected:** a map of kinds to judges, ruled out by D437; a mode or a stack filter, the cause of D4; a screen that decides the reach, which spends a model call on a fact a script can read.

### AD-9 — No presence screen in the first release (OQ-7)

- **Binds:** E01, E03
- **Prevents:** a screen call that gates nothing.
- **Rule:** The generic pipeline runs no screen. The 9 presence questions of the code screen, such as `repeatsWork`, `callsOutsideProcess` and `decidesBusinessRule`, gate checks of correctness and performance only, and none of the 5 judges of the first release is a check of either. The match by declared inputs (AD-8) does the gating that a script can do. A record may later declare a `screen` question; the screen then returns for the rules of E08, where a cheap presence question can spare a judge call, with its own measure of the share it empties, as `SCREEN_EMPTIED_SHARE_BY_JUDGE_TYPE_MAP` holds today.
- **Options rejected:** keep the screen as the brief proposed: every screen call would cost money and empty no call of a simplicity judge.

### AD-10 — A generic refuter and verifier that keep the method, read places of any source, and take the rule id as an optional label (D436, FR18, OQ-9)

- **Binds:** E01, E03
- **Prevents:** a refuter or a verifier tied to code files, patch mode and covered paths reading a document, and a drift of the method between the 2 pairs until the judge split.
- **Rule:** `refuter.md` and `verifier.md` under `agents/abstraction-review/` keep the method of the code ones: the claim as a test, the line that decides, the limiting clause, a defect outside its abstraction, keep as the default, reject only on a fact read on a line. They read a refute file or a verify file that holds the possible finding, the rules section of its judge cut by the merge, with `Rule id:` where the record has one, and the source under review: the item text and the cited lines of each source with the lines around them. A place is a source path, a heading and a line range, so a section of a document and a method of a file read the same. They hold none of the about 20 code-only rules of the code verifier. Each sentence of the method that the generic body keeps word for word from the code body goes into `.claude/skills/run-checklist/data/ruled-sentences.md` for both bodies, so the check `ruled-sentences` reports a drift; the code bodies do not change, they are only named in that file.
- **OQ-9, the model of the generic verifier:** PROPOSED Opus, for the reason of D135: a verifier on another model than the judge reads the evidence with other habits. The refuter stays on Sonnet. E01 measures the share of the verifier in the cost of a run; where it passes 25% of a run, an A/B with a Sonnet verifier arm on the eval documents of E04 is the evidence for the maintainer. The maintainer rules.
- **Options rejected:** reuse the code refuter and verifier, ruled out by D436; a verifier on Sonnet from the start, which drops the reason of D135 with no evidence; 1 shared body file for both pairs, which changes the code bodies (INV-10).

### AD-11 — The merge decides only what a script can check, and no specific rule clears a generic finding there (OQ-8)

- **Binds:** E01, E03
- **Prevents:** a script that decides a judgment, and a finding on a name the source does not hold (D292).
- **Rule:** The merge runs 6 steps. (1) It stops on returns of another plan, by the plan fingerprint, as D292 rules. (2) It drops a possible finding whose quoted place lies outside the item and the inputs the call held, with a stated reason. (3) It drops a possible finding whose quoted text does not stand in the source at that place, with a stated reason, so a finding names only names that stand in the source or the rule. (4) It sets apart a possible finding that a project convention leaves out (AD-13), never drops it. (5) It folds 2 possible findings of 1 item and 1 rule id into 1. (6) It numbers the rest and writes the refute and the verify files. The meeting of a specific rule and a generic finding, such as a name a caller reads in context, stays in the refuter and the verifier, through the limiting clauses of the rules section (D436). The first release ships no specific judge, so nothing meets in the merge.
- **Why:** The folds of the code merge, such as `FallbackUseFold` and `ScriptSettled`, rest on facts a script reads; whether a book exemption covers a finding needs reading.
- **Reopens:** when a judge bound to a kind of code ships and 2 checks give the same claim on the same lines by a fact a script reads.

### AD-12 — A finding names the failure, the item, the place and the claim, with the rule id as an optional label, and no field for a fix (D427, D431, FR17, INV-5, INV-6)

- **Binds:** E01, E05, E06
- **Prevents:** a direction line read as the fix.
- **Rule:** The judge output schema, the possible finding, the verdict and the finding have no field for a direction, a fix or a proposal; the schema of the judge workflow refuses an unknown key, so a direction line cannot pass through. The claim is 1 sentence of what the reader meets. The render prints the failure first, then the item path, the place and the claim.
- **Options rejected:** a direction field that the render leaves out, because a field that exists gets filled and read.

### AD-13 — A project leaves a rule out by its id and scope, in the conventions folder it already has (FR9, FR20, D430, D273)

- **Binds:** E02, E05
- **Prevents:** a second conventions format, and a convention that hides a finding from the user.
- **Rule:** The conventions of a project stay in `.claude/rules/conventions/`, in markdown files whose frontmatter `paths:` names the documents they cover, as the code review reads them. A line of the form `- Overrides: <rule id> on <kind>[, <kind>] [under <item id prefix>]` leaves out each finding of that rule on items of those kinds under that prefix, such as `- Overrides: prediction-failure on section under document:/` for the headings of a template the project keeps. The render prints each such finding apart, under the conventions line that left it out, and never drops it, as D273 rules that a project convention never refutes or lowers. The generic engine reads the file with its own small reader and imports none of `ProjectConventions.mjs`.
- **Options rejected:** a JSON file of the plugin's own, a second place for 1 kind of fact; a switch by kind alone, which leaves a rule out also where the project wants it.

### AD-14 — The plain interface: files in, files out, the same steps for any caller (D435, FR22, NFR5)

- **Binds:** E05, E06, E07
- **Prevents:** a hook that needs a construct only 1 host runs.
- **Rule:** The review takes 1 source: a markdown document (`--source`), an items file (`--items`), or a prepared run folder of the code review (`--from-code-run`, the migration test only). It writes the run folder, which holds `report.md` for a reader, `findings.json` for a process, and `coverage.md` and `coverage.json`. A caller runs the skill by its steps, which the SKILL.md lists as commands and workflow calls, and reads `findings.json`. The guide takes no input and returns its text; a topic slice, where one ships, is a file the caller names. Every action of the skills is named in plain words first, with a construct of Claude Code in parentheses, by `.claude/rules/prose.md`, section 11. The workflows need the Workflow tool of Claude Code; the SKILL.md names it in its `compatibility` field, and the steps say what each workflow does, so another host can run its agents in its own way.

### AD-15 — The BMad hook goes through `_bmad/custom/` of the project only, and E06 tries 3 seams in order (OQ-3, D435, INV-11)

- **Binds:** E06, E07
- **Prevents:** a change of BMad outside its customization, and a review that runs inside a subagent that cannot start a workflow.
- **Rule:** The hook is 2 entries in the `_bmad/custom/` folder of the project that uses BMad, which the plugin documents in `reference.md` of the review skill as text to paste; the plugin ships no BMad file. The guide: 1 entry in `_bmad/custom/bmad-agent-architect.toml`, `[agent] persistent_facts`, that says to read the guide skill before an architecture document is written or updated. The review: 1 entry that runs the review skill on the finished document after the document closes, and then reopens it with the intent update to fix each finding or record a reason. The spike tries the seam of the review in this order and keeps the first that works on 1 fictional brief:
  1. `_bmad/custom/bmad-facilitate.toml`, `[workflow] on_complete`, with the condition in its text that the template is 1 of the architecture templates of the architect. It runs in the main session after close, so the review can start its workflows.
  2. `[agent] persistent_facts` of the architect, saying the same, where `on_complete` does not reach the architect's runs.
  3. An `[[agent.menu]]` item of the architect that runs the review on request, where neither runs by itself.
- **Not chosen:** `[workflow] finalize_reviewers` of `bmad-facilitate`, because it runs beside the rubric walker, which may be a subagent that cannot start a workflow, and because it is skipped in the Quick depth; a template that `extends:` each architecture template, because it needs 1 file per template and its `lint:` hook runs a command, not a session; a change of an installed BMad file, ruled out by D435.
- **Spike questions:** does `on_complete` run on every depth and every architecture template; does the architect reopen the document on the findings; does the review find `findings.json` on the path the hook names; what does 1 hooked run cost on 1 fictional brief. This repository tries the spike on a fictional brief, in its own `_bmad/custom/`, only after a ruling in the decisions record, by `AGENTS.md`.

### AD-16 — The guide is a core built from the records, slices only on a measured need, chosen by name (OQ-6, FR24)

- **Binds:** E07
- **Prevents:** a guide rule the review does not hold, and a slice chosen by guess.
- **Rule:** The guide SKILL.md holds the core: the 2 principles with their procedures in the book's words, and for each record of the review its `failure`, its `question`, its `guide` sentence and its procedure as a check the writer runs on its own work. A rules check of the checklist compares the guide with the records: each record with a `guide` sentence stands in the guide, and the guide names no rule id with no record. A topic slice, such as an API boundary or a data schema, explains the same records for 1 topic and adds no rule; the first release ships the core only, and a slice is written only where the A/B of E07 shows the core misses a planted failure of that topic. A slice is chosen by its name, which the caller passes or the hook names per template, never by a guess of the skill.
- **Options rejected:** a guide generated by script from the records, which makes shipped prose a build output; slices from the start, which multiply the text before the A/B shows the core pays.

### AD-17 — The cost plan counts every stage and says filtered only on a filter (NFR1, NFR2, D8 lesson)

- **Binds:** all
- **Prevents:** a plan that leaves out the verify stage (backlog story 26), and a cost line that says filtered with no filter (defect D8).
- **Rule:** The plan step writes the cost plan of the extract, judge, refute and verify stages from the measured averages and the price table, and names a filter only where `--rules` or `--items-under` was passed. Each graded run records its measured cost per stage from the transcripts by the skill `run-eval`, against the plan. The averages of a generic judge start from the method judge's measured averages, `MEASURED_BY_JUDGE_TYPE_MAP` in `CostPlan.mjs`, until E01 measures its own.

### AD-18 — Models: Sonnet for the extractor, the judges and the refuter; Opus proposed for the verifier; effort fixed (D335, D135)

- **Binds:** all
- **Prevents:** a model change with no measure.
- **Rule:** Every judge starts on Sonnet (D429, D335) and moves to Haiku alone, by its own frontmatter, after it matches Sonnet on held-out items it was not tuned on. Every judge has held-out items from its start (FR26). Effort stays at the value of the agent file and is no lever in an A/B (D335). The extractor runs on Sonnet; its returns pass the quoted-name check, so a cheaper model fails loudly, and a Haiku extractor is a later A/B.

## Contracts the caller sees

The engine is plain Node modules. The forms below are written as TypeScript declarations so each field and each signature is exact; the files are `.mjs` with the same names. Every example is in a shop domain.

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
  boundary?: StatedText;      // what it promises or exposes: a signature, a type, a purpose line
  contentsText?: StatedText;  // a body, a pseudo-logic block, the text of a rule
  users: UserOfTheItem[];
  limits: StatedText[];       // D433, such as "quantity is between 1 and 99"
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

An example item in a shop domain, a rule the document states in 2 sections with no owner, kept as 2 items by D433:

```json
{ "id": "design:/order-lifecycle/an-order-counts-as-closed-when-every-shipment-is-delivered",
  "tree": "design", "kind": "rule", "name": "An order counts as closed when every shipment is delivered",
  "namePlace": { "source": "orders-architecture.md", "heading": "Order lifecycle", "fromLine": 88, "toLine": 88 },
  "parentId": "design:/order-lifecycle", "childIds": [],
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
  items: AbstractionItem[];     // design items, each field with its place
  partOutcomes: PartOutcome[];  // 1 for each stated part of the batch
}

export interface PartOutcome {
  partId: string;
  itemIds: string[];            // empty where the part is left out
  leftOutReason?: string;
}

// scripts/extract/document/CoverageReport.mjs
export type CoverageStatus = "entered" | "left out with a reason" | "left out with no reason" | "dropped by the quoted-name check";

export interface CoverageEntry {
  part: StatedPart;
  status: CoverageStatus;
  itemIds: string[];
  reason?: string;
}

export interface EmptyLookup {
  itemId: string;
  lookup: "parent" | "user" | "decision index";
  name: string;
}

export class CoverageReport {
  constructor(statedParts: StatedPart[], partOutcomes: PartOutcome[], failedFields: FailedItemField[], emptyLookups: EmptyLookup[]);
  listCoverageEntries(): CoverageEntry[];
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

### The rule record

The frontmatter of `agents/abstraction-review/judge-prediction-failure.md`, the first record:

```yaml
---
name: abstraction-review-judge-prediction-failure
description: "Internal to the Laminar review of any abstraction: judges 1 abstraction for a prediction failure."
model: sonnet
effort: low
omitClaudeMd: true
tools: [Read]
rule:
  id: prediction-failure
  failure: Prediction Failure
  tier: book
  needs: { all: [name], any: [contents, partialContents, boundary] }
  partialContents: judge
  unit: item
  kinds: any
  question: "Does my prediction from the name match what happens inside?"
  guide: "Before you write the contents of a named part, write what its name predicts, and check that the contents do exactly that."
---
```

The `guide` sentence above is a draft of E07 and passes the guide A/B before it ships; the `question` is the book's own sentence, as the verifier body quotes it today.

```ts
// scripts/rules/RuleRecords.mjs
export interface NeededInputs {
  all: InputName[];
  any: InputName[];
}

export type RuleTier = "book" | "narrower";

export interface RuleRecord {
  id: string;
  failure: string;
  tier: RuleTier;
  needs: NeededInputs;
  partialContents: "judge" | "skip";
  unit: "item" | "children";
  kinds: "any" | ItemKind[];
  question: string;
  guide: string;
  agentName: string;
  model: string;
  agentFile: string;
}

export class RuleRecords {
  static readFromTheAgentsFolder(agentsFolder: string): RuleRecords;
  listRecords(): RuleRecord[];
  findRecordById(ruleId: string): RuleRecord | undefined;
  readRulesSectionOfTheRecord(ruleId: string): string;  // the section the merge cuts for the refuter and the verifier
}
```

### The match, the judge plan and the cost plan

```ts
// scripts/plan/JudgeMatch.mjs
export class JudgeMatch {
  constructor(records: RuleRecords, itemInputs: ItemInputs, itemsFile: ItemsFile);
  isReachedByTheRecord(item: AbstractionItem, record: RuleRecord): boolean;
  listItemsReachedByTheRecord(ruleId: string): AbstractionItem[];
  listRecordsThatReachTheItem(itemId: string): RuleRecord[];
}

// scripts/plan/JudgePlan.mjs
export interface JudgeCall {
  callId: string;
  ruleId: string;
  agentName: string;
  model: string;
  itemIds: string[];     // 1 item, the children of 1 parent, or the leaf items of 1 parent
  parentId?: string;
  judgeFile: string;     // the item text with only the inputs the record needs, and the cited source lines
}

export interface PlanFilter {
  ruleIds: string[];         // --rules
  itemIdPrefixes: string[];  // --items-under
}

export interface JudgePlan {
  version: 1;
  planFingerprint: string;
  filter: PlanFilter;
  calls: JudgeCall[];
  stageCosts: StageCost[];
}

export function buildJudgePlan(itemsFile: ItemsFile, records: RuleRecords, filter: PlanFilter): JudgePlan;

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

export function estimateStageCosts(plan: JudgePlan, averagesByRuleIdMap: Map<string, CallAverages>): StageCost[];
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

// what 1 judge call returns for each finding; the workflow schema refuses any other key
export interface PossibleFinding {
  callId: string;
  itemId: string;
  ruleId?: string;
  failure: string;
  claim: string;               // 1 sentence of what the reader meets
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

export interface LeftOutByTheProject {
  possibleFinding: PossibleFinding;
  conventionsFile: string;
  conventionsLine: string;
}

export interface NumberedPossibleFinding extends PossibleFinding {
  number: number;
}

export interface MergeResult {
  numbered: NumberedPossibleFinding[];
  dropped: DroppedPossibleFinding[];
  leftOutByTheProject: LeftOutByTheProject[];
  refuteFiles: string[];
}

export function mergePossibleFindings(runFolder: string): MergeResult;

// scripts/merge/ProjectConventions.mjs
export interface RuleOverride {
  ruleId: string;
  kinds: ItemKind[];      // empty means every kind
  itemIdPrefix: string;   // empty means every item
  conventionsFile: string;
  line: string;
}

export function readRuleOverrides(projectRoot: string, sourcePath: string): RuleOverride[];
export function findOverrideOfThePossibleFinding(possibleFinding: PossibleFinding, item: AbstractionItem, overrides: RuleOverride[]): RuleOverride | undefined;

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
  decision: "keep" | "lower" | "combine" | "reject";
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
  ruleId?: string;
  claim: string;
  places: QuotedPlace[];
  confidence: Confidence;
}

export interface ReviewResult {
  version: 1;
  source: string;
  findings: Finding[];
  leftOutByTheProject: (Finding & { conventionsLine: string })[];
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
node "<skill>/scripts/runAbstractionReview.mjs" plan --run "<run>" [--rules <id,...>] [--items-under <prefix,...>]
# the cost check: the user decides
# workflow abstraction-review-judge
node "<skill>/scripts/runAbstractionReview.mjs" merge --run "<run>"
# workflow abstraction-review-verify
node "<skill>/scripts/runAbstractionReview.mjs" render --run "<run>"
```

## Cost model

The basis. Every number below is computed from the measured averages and the price table in `plugins/laminar/skills/review/scripts/review/prepare/agents/CostPlan.mjs`, where new tokens count at the cache write price: Sonnet $2.5 per million new tokens, $10 per million output tokens, $0.1 per million cache reads; Opus $5, $20 and $0.2. The trial numbers of the PRD, about $0.025 a judge call and $6.44 for trial 2, are plan estimates that leave out the verify stage (OQ-14), so they are the bounds the measure is read against, not the basis of the estimate.

Per call:

| Call | New tokens | Output | Cache read | Dollars | Source |
|---|---|---|---|---|---|
| code method judge, Sonnet | 3,460 | 470 | 21,130 | about $0.0155 | measured |
| generic judge, Sonnet | about 3,000 | about 450 | about 15,500 | about $0.0136 | estimate: a body of about 1,000 words in place of about 5,000 lowers the cache read only |
| generic judge, Haiku | same | same | same | about $0.0007 | estimate, after OKR-9 |
| refuter, Sonnet | 8,320 | 730 | 11,030 | about $0.0292 | measured fit |
| verifier, Opus, per item | 9,660 | 950 | 18,740 | about $0.071 | measured fit |
| extractor, Sonnet, per batch | about 8,000 | about 3,000 | about 10,000 | about $0.05 | estimate |

1 finding from this table: a smaller body barely lowers the cost of a call, because the body sits in the cached prompt; it lowers variance (D335). The cost of a run follows the number of calls, so AD-8 (leaf items of 1 parent share 1 call, parent-level calls for the rules of the children, no call where the inputs are missing) and AD-9 (no screen) are the cost levers, and Haiku is the large lever later.

Per run, for 1 architecture document of about the size of the trial document, about 150 items, at 0.2 possible findings per judge call and 25% refuted (`REFUTED_SHARE`):

| Run | Judge calls | Judge | Refute | Verify | Extract | Total | Against the bounds |
|---|---|---|---|---|---|---|---|
| E01, Prediction Failure only | about 70 | about $0.95 | 14 calls, about $0.41 | about 4 items, about $0.28 | about 10 batches, about $0.50 | about $2.15 | under $4 (Good) |
| First release, 5 judges | about 260 | about $3.54 | 52 calls, about $1.52 | about 10 items, about $0.71 | about $0.50 | about $6.27 | under $6.44 (Passable), over $4 (Good) |
| First release, judges on Haiku where OKR-9 passes for half | about 260 | about $1.86 | about $1.52 | about $0.71 | about $0.50 | about $4.59 | near Good |

Per kept finding: trial 2 kept about 0.17 findings a judge call. At that yield, the first release keeps about 44 findings for about $6.27, about $0.14 a kept finding, at the Passable bound of OKR-6. `[ASSUMPTION: the generic judges keep findings at the yield of trial 2; E01 measures the yield of 1 judge first.]`

What a reader of the table must know: the call counts are estimates from the item counts of trial 2 and the matching of AD-8, and E01 replaces each with a measure. Where E01 measures more than $0.15 a kept finding for Prediction Failure alone, the levers in order are: an item filter as D46 has for code (a field whose name only restates its type reaches no judge), a lower batch limit for the extractor, and then the Haiku test of OKR-9.

## The thin slice E01

The first buildable unit is 1 rule end to end, so the extraction and the invented names are measured with 1 judge before 5 judges multiply the cost.

What E01 builds, in build order:

| Step | What | Checked by |
|---|---|---|
| 1 | The item form, `ItemsCheck`, `ItemIds`, `ItemInputs`, and `item-model.md` | unit tests at no model cost |
| 2 | The rule record reader and `judge-prediction-failure.md`, with its wording-test record and held-out items | the checklist; the spike of AD-7 on both hosts |
| 3 | `DocumentOutline`, the extractor body, the extract workflow, the quoted-name check, `CoverageReport` (a thin form of E02: every stated part with its status) | unit tests of the outline and the check; 1 extraction of each eval document, its coverage read by hand |
| 4 | `JudgeMatch`, `buildJudgePlan`, the cost plan with every stage, the judge workflow | the test of the items each record reaches on each eval document, at no model cost |
| 5 | The generic refuter, the generic verifier, the merge, the verify workflow, the ruled sentences shared with the code bodies | the checklist; a fake run of the workflows |
| 6 | The render, `report.md` and `findings.json` | unit tests |
| 7 | 3 fictional eval documents of a shop, with planted prediction failures and the forms the book calls simple, and their expected and forbidden lines | the eval integrity pass of the skill `run-eval` |
| 8 | `buildItemsFileFromTheCodeRun` and the migration test | below |

The migration test. For each eval case of the code review whose `judges.txt` names `judge-simplicity-method` and whose `expected.md` names Prediction Failure, the test runs the code review's own `extract` and `prepare` unchanged, converts the prepared method abstractions into items of kind `operation` (name, signature as `boundary`, body as `contentsText`, class as parent, the other methods as siblings), runs the generic Prediction Failure judge with the generic refuter and verifier, and grades only the Prediction Failure lines, expected and forbidden. The command that lists the cases is `grep -l simplicity-method plugins/laminar/evals/review/*/judges.txt | xargs -n1 dirname | while read d; do grep -q "Prediction Failure" "$d/expected.md" && echo "$d"; done`. Each miss is classed by what the generic judge lacked, such as the call sites or a literal of a condition, which is the evidence for the judges bound to a kind of code after the first release (D432). The result is OKR-12.

E01 is done when 1 graded run on the 3 eval documents keeps the planted prediction failures after the verify stage, keeps 0 findings on the simple forms and 0 findings on an invented name, shows a coverage report with every stated part entered or left out with a reason, and records its measured cost per stage; and when the migration test records its share.

The paid runs of E01, as estimates for the go of the person who runs the session (INV-12): the 3 eval documents, about $1 each by the cost model for small documents, about $3; the migration test, about 3 operation items for each of the listed cases, about $0.03 a call with refute and verify, about $5; 3 repeats of 1 document for OKR-8, about $3. About $11 in all, each run under its own go by `.claude/rules/session-work.md`, section 3.

## Consistency conventions

| Concern | Convention |
|---|---|
| JSON keys | camelCase, as the code review writes them |
| A file of the run folder | `outline.json`, `extractor-returns/`, `items.json`, `coverage.json`, `coverage.md`, `judge-plan.json`, `judge-returns/`, `merge.json`, `refute/`, `verify/`, `findings.json`, `report.md` |
| A place | a source path, a heading and a line range, `fromLine` and `toLine`, 1-based and inclusive |
| An item id | AD-4 |
| A rule id | kebab case of the book failure or the book rule, never renamed, never used again after retirement |
| An agent name | `abstraction-review-<role>`, such as `abstraction-review-judge-prediction-failure` |
| A version field | `version: 1` in every JSON file a caller reads; a step stops on another value |
| Text from the source | word for word in `name`, `StatedText.text` and `QuotedPlace.text`; no field holds a word the source does not hold, except the claim and the fields of a finding |
| Script methods | names start with a verb and say what they return, by the skill `code-style` of the plugin laminar |
| New words | each gets its row in the vocabulary of the checklist before a shipped file uses it, such as Abstraction item, stated part and rule record |

## Stack

| Name | Version |
|---|---|
| Node | 22 or later, as `AGENTS.md` requires; no new package |
| Claude Code | 2.1.277 or later, as `AGENTS.md` requires; the workflows need its Workflow tool |
| BMad Method | 7.2.1, as installed, for the hook spike only |

No new library is added. The markdown outline is a line reader of headings, lists, tables and fences, as the code review reads source lines today.

## Structural seed and operations

The new files stand in the folder tree of [Design paradigm and boundaries](#design-paradigm-and-boundaries). The run folder stands outside the reviewed tree, as the code review's does. The operational rails are the spending limits of `.claude/rules/session-work.md`, section 3, the cost check before the judge workflow, the measured cost of each graded run by the skill `run-eval`, and the checklist before every stage of a change.

```mermaid
erDiagram
  ITEMS_FILE ||--|{ ABSTRACTION_ITEM : holds
  ABSTRACTION_ITEM ||--o{ ABSTRACTION_ITEM : "parent of"
  ABSTRACTION_ITEM ||--|{ SOURCE_PLACE : "stated at"
  RULE_RECORD ||--o{ JUDGE_CALL : "reaches items through"
  JUDGE_CALL }o--|{ ABSTRACTION_ITEM : judges
  JUDGE_CALL ||--o{ POSSIBLE_FINDING : returns
  POSSIBLE_FINDING ||--o| VERDICT : "ruled by"
  POSSIBLE_FINDING ||--o| FINDING : "kept as"
  STATED_PART ||--o{ ABSTRACTION_ITEM : "entered as"
```

## Contract index

| Contract | Status | Owning epic | Canonical path |
|---|---|---|---|
| Abstraction item, `items.json` | PROPOSED | E01 | `plugins/laminar/skills/abstraction-review/item-model.md` |
| Rule record, the `rule` frontmatter | PROPOSED | E01 | `plugins/laminar/agents/abstraction-review/judge-*.md` |
| Input names and what gives each | PROPOSED | E01, grown by E03 and E08 | `plugins/laminar/skills/abstraction-review/scripts/items/ItemInputs.mjs` |
| Coverage report | PROPOSED | E01 thin, E02 full | `coverage.json` of the run folder |
| Possible finding, the judge output schema | PROPOSED | E01 | `plugins/laminar/workflows/abstraction-review-judge.js` |
| Refute and verify files, refutation and verdict | PROPOSED | E01 | `plugins/laminar/workflows/abstraction-review-verify.js` |
| `findings.json` | PROPOSED | E01, exposed by E05 | `plugins/laminar/skills/abstraction-review/reference.md` |
| The `Overrides:` line of a project convention | PROPOSED | E02 | `plugins/laminar/skills/abstraction-review/reference.md` |
| The BMad hook entries | spike | E06 | `plugins/laminar/skills/abstraction-review/reference.md`, as text to paste |

## Capability map

| Epic | Capability | Location | Governing decisions |
|---|---|---|---|
| E01 | thin slice, Prediction Failure end to end, migration test | `skills/abstraction-review/`, `agents/abstraction-review/`, 3 workflows | AD-1 to AD-12, AD-17, AD-18 |
| E02 | full extraction, change marks, coverage, conventions | `scripts/extract/`, `scripts/merge/ProjectConventions.mjs` | AD-3, AD-4, AD-5, AD-6, AD-13 |
| E03 | Incomplete Mental Model, Working Memory Overload, Compression Failure, Unnamed Part Failure | `agents/abstraction-review/judge-*.md`, `decisionIndex` in `ItemInputs` | AD-7, AD-8, AD-10, AD-11, AD-18 |
| E04 | eval documents, 1 plan outside software | `plugins/laminar/evals/abstraction-review/` | AD-17 |
| E05 | the review skill, its interface, name and trigger | `skills/abstraction-review/SKILL.md`, `reference.md` | AD-14 |
| E06 | the BMad hook spike | the `_bmad/custom/` of a project; text in `reference.md` | AD-15 |
| E07 | the design guide and its A/B | `skills/design-guide/SKILL.md` | AD-16 |
| E08 | system-scale rules | new records; a `screen` key where a presence question pays | AD-8, AD-9 |

## Explicitly deferred decisions

| Deferred | Owner | Trigger to revisit |
|---|---|---|
| The `needs`, `unit` and procedure of the 4 judges of E03, beyond the input names fixed here | E03 | the start of each judge's story |
| How the Incomplete Mental Model judge reads the decision index: 1 call per rule item with the index of every other rule item, or another unit | E03 | the first eval document with 1 rule in 3 places |
| The code-only stages of the code review in the generic engine: the I/O screen, the test plan, covered paths, SARIF, the decided input | the judge split of the initiative one-shot | the migration of the first code judge (D429) |
| A screen for the rules of E08 | E08 | a rule whose presence question empties calls, measured |
| The codebase as a source of the current contents of a modified part | backlog 50 | after the item form ships |
| Topic slices of the guide | E07 | the core misses a planted failure of 1 topic in the A/B |
| A Haiku extractor | E02 | the quoted-name check drop rate of the Sonnet extractor is known |
| How a writer records a reason against a finding of a document | the maintainer (OQ-11) | E05 |

## Disagreements with the PRD

1. OKR-12 and E01 say the migration test runs the generic Prediction Failure judge "with a call-site judge". A call-site judge is a judge bound to a kind of code, which D432 puts after the first release, and no call-site input exists before `callSites` has a way in. This architecture runs the generic judge alone and classes each miss by the input it lacked, so the share of OKR-12 measures the generic judge, and the misses become the case for the call-site judge. The party rules whether OKR-12 keeps its wording.
2. The PRD puts the coverage report in E02. Without it, E01 cannot show what the 1 judge never saw, and OKR-3 and OKR-4 are then read on a run that hides its drops. This architecture moves a thin coverage report, every stated part with its status, into E01, and leaves the change marks, the conventions and the full part forms in E02.
3. FR2 lists the siblings as a field of the item. This architecture derives the siblings from the parent and stores no siblings field (AD-2), so the 2 cannot disagree. The input `siblings` stays in the list a judge declares.
4. The brief and FR19 describe the rule record as its own record beside the judge. This architecture makes the judge agent file the record (AD-7). It still feeds the judge, the guide, the findings and the project conventions from 1 place, as FR19 asks, but it is not a separate file.
5. The pipeline of the brief keeps a screen. This architecture drops it for the first release (AD-9).
6. OKR-7 Good, at most $4 a run, is not reached by the estimate for 5 judges on Sonnet, about $6.27; it needs the Haiku moves of OKR-9 or a lower call count than estimated. The maintainer reads the bands with this estimate (OQ-13).
7. The risk "2 refuter and verifier pairs drift" names "1 shared statement of the method that both pairs cite". An agent body cannot cite a file it does not read, so this architecture uses the ruled sentences of the checklist for the sentences both pairs share word for word (AD-10), which reports a drift and changes no code body.

## Open questions

What stays for the maintainer to rule:

- OQ-9: Opus or Sonnet for the generic verifier; proposed Opus (AD-10), with the measure of E01 as evidence.
- OQ-2: the names of the 2 skills; this document uses the working names `abstraction-review` and `design-guide`.
- OQ-11: how a writer records a reason against a finding of a document; `findings.json` keys each finding by rule id and item id, so a decided input as D273 describes can match it.
- OQ-12, OQ-13 and OQ-14, as the PRD lists them, now with the cost estimate of this document.
- Each AD of this document, which is PROPOSED; the rulings the party takes go into the decisions record in the same turn.
- The spike of AD-15 needs a ruling before this repository adds a hook entry to its own `_bmad/custom/`, by `AGENTS.md`, *Subagents, plans and records*.
- The 7 disagreements above.

## Calls made with no person present

- The template is `arch-spine`, the template the architect gives for an initiative whose epics share contracts; the caller named an epic tech design or a solution design as the kind, and `arch-epic` holds 1 epic while this design binds E01 to E08. From the solution design it takes 1 part: each decision names the options it rejected.
- The engine of `bmad-facilitate` was not run: the caller fixed the output path and every topic, no person was present to answer its questions, and its finalize reviewers start subagents, which a subagent does not start. The template's sections and its done-when list were followed by hand.
- The template says to leave field lists and payloads to the epic tech design; the caller asked for every type and every public signature, so they stand in [Contracts the caller sees](#contracts-the-caller-sees) and bind E01 only. The judges of E03 get no invented schema (deferred).
- Every OPEN item the caller named is decided here as PROPOSED, with the options rejected; none is decided as a ruling.
- The cost model uses the measured averages and the price table of `CostPlan.mjs`, not the trial plan estimates, because those leave out the verify stage.
- The working skill names `abstraction-review` and `design-guide` stand in paths and code only, until OQ-2 is ruled; neither is a vocabulary row yet.
- The consumer session is not named; no project word, name or code stands in this file.
- The guide sentence of the first record is a draft, marked as such, because the guide is gated by the A/B of E07.
- Every quote of the book here is a sentence that a shipped agent body already quotes and the quote check passes today.
