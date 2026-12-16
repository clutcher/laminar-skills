---
title: "PRD: review any abstraction by the simplicity rules of the book"
template: prd
status: draft
created: 2026-12-10
updated: 2026-12-16
author: bmad-agent-pm
sources: [_bmad-output/initiative-review-any-abstraction/analysis-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/initiative-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/tickets/, docs/records/decisions.md]
---

# PRD: review any abstraction by the simplicity rules of the book

## Table of Contents

- [Problem and users](#problem-and-users) — who has the problem, the 3 users, why now
- [OKRs](#okrs) — the success measures with 3 bands each
- [Scope and non-goals](#scope-and-non-goals) — in now, later, never
- [Invariants](#invariants) — the rules every epic keeps
- [Functional requirements](#functional-requirements) — FR1 to FR27, each with its source
- [Non-functional requirements](#non-functional-requirements) — cost, variance, Haiku, hook, generic
- [Shared nouns and seams](#shared-nouns-and-seams) — the words several epics share, and the outside owners
- [Journeys](#journeys) — the architect, the maintainer, the decider of the consumer session
- [Capabilities Matrix](#capabilities-matrix) — capabilities to epics and OKRs
- [Epic map and release slices](#epic-map-and-release-slices) — the thin slice first, the release, the later epics
- [Deferred decisions and risks](#deferred-decisions-and-risks) — the OPEN items for Winston and the maintainer
- [Calls made with no person present](#calls-made-with-no-person-present)
- [Assumptions](#assumptions)

## Problem and users

This PRD is for Winston (the BMad architect, who writes the architecture next), Sofia (the BMad Product Owner, who reworks the epics and stories from it) and the maintainer. It builds on the analysis [analysis-review-any-abstraction.md](analysis-review-any-abstraction.md) and the rulings D335, D426 to D437 and D462 to D476 in `docs/records/decisions.md`. Every ruling is named by its D-number only.

The problem. The review of the plugin laminar judges code only. A writer of a design, such as the architect agent of BMad, meets the simplicity rules of the book only after the code exists, so the rework comes late. The book says the rules are not bound to code: "This principle applies to any named whole and not only to code, because parts and details exist wherever something has an inside." (*The Single Level of Abstraction Principle*, *What Single Level of Abstraction Means*). D426 rules that every name is an abstraction with a boundary and contents, at every scale, from a method to a class, module, service, system, room or building, and that some rules need the parent and the siblings of the abstraction. 2 trials of the shape mode of the code review on an architecture document of the project show that the judges find real failures in a design document once its content enters the model (5 kept findings in trial 1, 44 in trial 2), and that the extraction, not the judging, decides the result: what the extractor drops is never judged, and what it invents is judged as if the document said it (about 7 of 44 kept findings). The current judges also carry prior issues: large bodies that vary between runs (D335), a direction line that readers take as the fix (D431), invented names (D292), and code-only inputs (D191).

What this is. 2 skills of the plugin laminar (D432): a guide that a writer reads before the work, and a review that judges the finished work by the same rules. The review runs on a new set of generic judges, 1 natural question per call, Sonnet first (D429, D335), which the code review migrates onto later, where a generic judge matches a code judge on its eval cases. In the end both kinds of judge exist, generic and bound to a kind of code; the first release ships the generic judges only (D432), and a judge reaches the items whose kind and fields give the inputs it declares, never by a 1-to-1 map of kinds (D437).

Why now. A consumer session of the plugin waits for design rules and a review of architecture documents before its own work goes on, and the judge split of the code review (D335) needs the same small judges that this initiative writes first.

The users:

- The architect agent of BMad, and any writing process that produces a design: it reads the guide before it writes and calls the review on its finished document through a plain interface (D435). Its job is a design that needs no rework when its code is reviewed.
- The maintainer: builds, grades and releases the judges, pays for the runs, and decides what the decider of a track may not.
- The decider of the consumer session: reads the findings, and may read the check records as evidence for a fix or a recorded reason, never as an authority over its own project rules or its rubric.

Non-users: a reader who wants a check of stack, deployment, observability, cost, security standards, data migrations or contract versioning. Those checks stay with the rubric of the writing process (D434).

## OKRs

All bands below are John's proposal, made with no person present; the maintainer confirms or changes them (OQ-13). Each key result is read on the eval documents of E04 by the skill `run-eval`, after the verify stage (D265), because no production use exists before the release. The trial numbers are plan estimates that leave out the verify workflow, so a measured number of this initiative is not a like-for-like compare with them (OQ-14).

**Objective 1: the review finds the failures of the book in a design document, and nothing else.**

| OKR | Measure | Today | Passable | Good | Excellent | How and when it is read | Epics |
|---|---|---|---|---|---|---|---|
| **OKR-1 — Planted failures kept** | Share of the planted failures of the eval documents that the review keeps after the verify stage | no generic review | 70% | 85% | 95% | graded eval run at the end of E01, E03 and before the release | E01, E03, E04 |
| **OKR-2 — Simple forms pass** | Kept findings on the forms of the eval documents that the book calls simple | no generic review | 0 | 0 | 0 | same run | E01, E03, E04 |
| **OKR-3 — Invented names** | Kept findings that name a part, owner or body the source document does not state | about 7 of 44 in trial 2 | 0 | 0 | 0 | same run, each finding checked against its source place | E01, E02 |
| **OKR-4 — Coverage** | Share of the stated parts of an eval document that the coverage report lists as entered, or as left out with a reason | trial 1 dropped endpoints, tables, flows and rules with no report | 100% | 100% | 100% | coverage report of each eval run, at no model cost | E02 |
| **OKR-5 — Outside software** | Planted failures kept on the 1 plan outside software | none | 1 kept | all kept | all kept, 0 on its simple forms | same run | E04 |

**Objective 2: the generic judges cost less and vary less than the code judges, and can move to Haiku.**

| OKR | Measure | Today | Passable | Good | Excellent | How and when it is read | Epics |
|---|---|---|---|---|---|---|---|
| **OKR-6 — Cost per planted failure kept** | Measured cost of 1 review run on an eval document, refuter and verifier included, divided by the planted failures it keeps; a kept finding that is no planted failure is not counted | not measured; trial 2 gave about $0.15 per kept finding by plan estimate, verify left out, which is another measure | bands set from the first graded run of E01 (OQ-13) | bands set from the first graded run of E01 (OQ-13) | bands set from the first graded run of E01 (OQ-13) | measured cost from the transcripts of each graded run | E01, E03 |
| **OKR-7 — Cost per run** | Measured cost of 1 review of 1 architecture eval document of about the size of the trial document | $6.44 by plan estimate, verify left out (trial 2) | at most $6.44 | at most $4, read as a target; a first release on Sonnet lands at the Passable band of at most $6.44, by the estimate of about $6.27 (D475) | at most $2 | same | E01, E02, E03 |
| **OKR-8 — Stable result** | Planted failures kept in each of 3 runs of the same eval document | not measured | kept in 2 of 3 runs | kept in 3 of 3 runs | kept in 3 of 3 runs with the same rule id and place | per-case A/B of the skill `run-eval` | E03 |
| **OKR-9 — Haiku-ready** | Generic judges that match Sonnet on Haiku, on held-out items they were not tuned on (D335) | 0 of the code judges | every judge has held-out items | 1 judge matches | half of the judges match | per-judge A/B on held-out items | E03 |

**Objective 3: the architect gets tools that cut rework, and the code review gets a way to migrate.**

| OKR | Measure | Today | Passable | Good | Excellent | How and when it is read | Epics |
|---|---|---|---|---|---|---|---|
| **OKR-10 — Guide pays** | Kept findings of the review on 1 fictional brief written by the architect with the guide, against without it | no guide | fewer with the guide (the release gate) | at least 30% fewer | at least 50% fewer | A/B of E07 before the release | E07 |
| **OKR-11 — Hook works** | The BMad architect calls the guide and the review at its own steps through BMad customization only, on 1 fictional brief | no hook | tried once end to end | tried on 2 templates of the architect | tried on every architecture template of the architect | spike run of E06 before the release | E06 |
| **OKR-12 — Migration test** | Share of the expected findings of the eval cases of today's method judge, on the rules that D464 sorts into the laminar layer only, that the generic Prediction Failure judge finds on code-kind items; a miss on a rule of the code-convention layer does not count, no call-site judge is added to raise the share, and the judge is never tuned on those eval cases (D464, D432) | not run | measured and recorded | at least 80% | at least 95% | migration test of E01 | E01 |

Counter-metrics:

- OKR-2 and OKR-3 keep OKR-1 honest: a review that keeps more planted failures by reporting simple forms or invented names does not pass.
- OKR-7 keeps OKR-1 and OKR-4 honest: more items and more judges per item raise the cost, as trial 2 grew calls 4 times by extraction alone.
- The rejected and lowered counts of the verifier keep OKR-6 honest: a cheaper run that skips the verify stage does not count.

## Scope and non-goals

In now (the first release):

- The review skill with the generic judges of the failures of the book that apply to a document (D432, D434).
- The Abstraction item, the check records, the document extractor and its coverage report.
- The generic refuter and verifier (D436), and the report.
- The eval documents with planted failures, simple forms and 1 plan outside software.
- The plain interface for any process, and the BMad hook designed and tried before the release (D435).
- The guide skill, only if its A/B shows fewer findings with the guide (OKR-10); else it ships later.

Later, each with what brings it in:

- The system-scale rules of correctness and performance, backlog story 111: a later epic of this initiative (D434), E08. These checks run on abstractions of software at any scale, such as the services of an architecture document (D468).
- The judges bound to a kind of code: after the first release (D432), when a code input such as call sites is needed.
- The migration of the code judges onto the generic judges: by the judge split of the initiative one-shot, where a generic judge matches the code judge on its eval cases (D429). The code refuter and verifier move with it (D436).
- The codebase as an input (backlog 50, D184): a third extractor into the Abstraction item, after the item exists.

Never in this initiative:

- A design fix or a direction line in a finding (D427, D431).
- A check that no failure of the book covers: data migrations, contract versioning, stack, deployment, observability, cost and security standards, which stay with the rubric of the writing process (D434).
- A check of correctness or performance on an abstraction beyond software, such as a room or a folder tree: the book states correctness and performance at every scale of software, with no sentence that limits them to code, and is silent beyond software, where it carries only the 2 principles and prediction (D468). The simplicity checks run on any abstraction; the correctness and performance checks run on abstractions of software at any scale, in E08.
- Open construct overload for documents (FR12).
- A rule the book does not state: a hard count of sections or components, a depth ruling with no forecast of change, 1 naming dimension forced across parents (D428).
- A change of the existing code review, its judges, its refuter or its verifier (D429, D436).
- A change of BMad outside its customization (D435).

What stays and what changes:

| Part | Stays | Changes | Added |
|---|---|---|---|
| Code review skill, its judges, refuter, verifier, shape mode | as it is (D429, D436) | nothing in this initiative | — |
| Shape-mode script defects D1 to D8 | in the code review | not fixed here; 1 backlog story (analysis section 3) | their design lessons become requirements here |
| Design skill | as it is | nothing | — |
| Generic review | — | — | new skill, new judges, new refuter and verifier |
| Guide skill | — | — | new skill `abstraction-guide` (D432, D473), gated by OKR-10 |
| BMad | as installed | only through `_bmad/custom/` (D435) | the hook |

Candidates to cut from the first release, listed and not cut, because no person is present (OQ-12): the Working Memory Overload judge and the Compression Failure judge (their inputs in a document are the least proven by the book report), the topic slices of the guide, and the eval of the trigger of the skill description.

## Invariants

- **INV-1 — No client words:** Every file of this initiative shall name a project only as "the project" or by its project alias, because the repository is public.
- **INV-2 — No project code:** Every file of this initiative shall hold no code of a project.
- **INV-3 — No invented owner:** IF the source states no owner for a rule, THEN the extractor shall keep the rule as its own item under each place that states it (D433, D469). The Incomplete Mental Model finding on such a rule says that the document states 1 decision in several sections; it names the design only where the document itself gives the decision to 2 or more named parts (D469).
- **INV-4 — No invented names:** IF the source states no name or body for a part, THEN the extractor shall add no name and no body (D433, D292).
- **INV-5 — Failure only:** Each finding of the generic review shall name 1 cognitive failure of the book and its place (D427).
- **INV-6 — No fix in a finding:** IF the claim of a possible finding of the generic review proposes a direction or a design fix, THEN the verifier shall lower or reject it, and no finding has a field for a fix (D427, D431, D471).
- **INV-7 — Book only:** Each check record shall rest on a sentence of the book or on a recorded ruling of the book's author (`.claude/rules/authority.md`, sections 1, 2 and 7).
- **INV-8 — Framed by failure:** Each check shall be framed by the cognitive failure it detects (`.claude/rules/authority.md`, section 4).
- **INV-9 — Absence is no defect:** IF an item lacks an input that a judge declares, THEN the pipeline shall not send that item to that judge (D437).
- **INV-10 — Code review unchanged:** IF a change edits the existing code review or its judges, refuter or verifier, THEN the judge split shall own that change (D429, D436).
- **INV-11 — BMad by customization:** IF the hook needs a change of BMad, THEN the change shall stand in `_bmad/custom/` only (D435).
- **INV-12 — Paid runs within limits:** Every paid run of this initiative shall follow the spending limits of `.claude/rules/session-work.md`, section 3.

## Functional requirements

The BMad template of an initiative PRD keeps requirement ids for the epic PRDs; this PRD writes them here because the maintainer asked for them (see Calls made). Each line names its source: a ruling, the analysis (A, with its section), the brief (B, with its section), or the book report (BR, with its section). A line marked PROPOSED rests on an agreed direction that no ruling holds yet; Winston designs it, and the maintainer can still change it.

| Id | Requirement | Source |
|---|---|---|
| FR1 | The review shall read each input as Abstraction items, 1 format for every input kind. | B3, PROPOSED; D437 needs a common item |
| FR2 | Each Abstraction item shall give the inputs that the questions of the book need: name, boundary, contents, parent, users and source place (section and lines). An item stores no siblings field: the siblings come from its parent, and a check still declares siblings as an input (D475). The exact field set is OPEN for Winston (OQ-4), but an item shall have at least a name for any check, and a name plus at least 1 statement of what it holds or does for a Prediction Failure check (FR4). | BR3, D426, D428, D463, D475 |
| FR3 | Each Abstraction item shall carry a field for the limits its source states, such as a maximum count or an allowed range. | D433 |
| FR4 | The kinds of item shall include the kind other; the rest of the kind list is OPEN for Winston (OQ-4). An item shall reach a Prediction Failure check only where it has a name and at least 1 statement of what it holds or does, such as its contents, description, purpose or paths; the check compares the prediction from the name only with what is stated, and an absence is no finding. | D437, D463; B3 PROPOSED |
| FR5 | The extractor of a markdown document shall produce 2 trees: the design the document describes, and the structure of the document itself (title, chapters, sections, subsections). | D426 |
| FR6 | The extractor shall invent no owner, name or body; a rule with no owner shall stay its own item under each section that states it. | D433, D292 |
| FR7 | Each item that changes an existing part shall show which parts are unchanged, or mark the part partial where its current contents are not known. | A1.4 (lessons of D2 and D6) |
| FR8 | The review shall write a coverage report before any judge runs: each stated part, entered or left out, with the reason. | A1.3, A5.1, epic extraction-and-coverage |
| FR9 | The review shall report a heading of a fixed template like any name, and a project shall leave those findings out through its project conventions. | D430 |
| FR10 | Each generic judge shall ask 1 natural question per call, on Sonnet first. | D429, D335 |
| FR11 | Each judge shall declare the inputs its rule needs, and the pipeline shall send it every item whose kind and fields give them, many-to-many, with the kind other reaching each judge whose inputs it holds. | D437 |
| FR12 | The first release shall ship generic judges for the failures of the book that apply to a document: Incomplete Mental Model, Prediction Failure, Working Memory Overload, Compression Failure and Unnamed Part Failure; open construct overload stays out for documents. | D432, D434, BR1, BR6 |
| FR13 | Each judge shall follow a procedure from its check record, in the order the book's question needs, such as the prediction from the name before the reading of the contents. | B3 PROPOSED, A2 (D58) |
| FR14 | The Compression Failure judge shall ask the book's question: "Does this code group into recognizable steps, or does every line demand equal attention?", applied to the parts of an item. | A3 (story 4.4), BR3 |
| FR15 | The children of 1 parent shall be judged for Unnamed Part Failure on 1 level inside that parent, and no rule shall compare the naming dimension of 2 parents. | D428; story 4.6 reframe PROPOSED (A3) |
| FR16 | The review shall report a gap of a document only where a failure of the book applies, such as 2 writers of 1 table, which is an Incomplete Mental Model because a reader of 1 writer cannot see the other and is no check of a single owner (D475), or a misleading name in a state model. | D434, D475 |
| FR17 | Each finding shall name its cognitive failure, its item and its source place, with the rule id as an optional label, and no direction line. | D427, D431, D436 |
| FR18 | The generic review shall have its own refuter and verifier that keep the method of the code ones (the claim as a test, the line that decides, the limiting clause, a defect outside its abstraction), read places of any source, and work with and without rule ids. | D436 |
| FR19 | Each check shall keep its record, which is its own stable id (a short marker of its cognitive failure and a number, such as P1 and P2), its needed inputs and its question, as a block of data lines in the judge body beside the text of the check, so 1 edit changes both and the commit gate sees it; no table in a script shall repeat it. The run plan alone shall set the model of each call. | D470, D462 |
| FR20 | A project shall narrow the scope of a laminar rule, such as leaving out the headings of a fixed template, and shall turn off a code convention; it shall never turn off a laminar rule and never add to one. | D465, D430 |
| FR21 | The review shall let a tool match a finding across runs by its rule id and its item, so the item id shall stay stable across runs of 1 document. | D273; stability across edits OPEN (OQ-10) |
| FR22 | The guide and the review shall take their input and return their result through a plain interface that any process can call at its own step. | D435 |
| FR23 | The hook into the architect workflow of BMad shall be designed and tried before the release. | D435 |
| FR24 | The guide skill shall give the 2 principles with their procedures and teach the procedure of each failure, so the writer can check its own work, and shall add no rule the review does not hold. | D426, D432; B3 PROPOSED |
| FR25 | The eval documents shall be fictional and written in the templates of the architect of BMad, at least 1 per template, so a run also shows that every part form of those templates enters the model. They shall hold planted failures in each part kind and 1 planted table-name failure, forms the book calls simple, a held-out part that no tuning reads, and 1 plan outside software. Real architecture documents of a project shall enter only its private measurement set. | D467, epic eval-documents, A1.3, A3 (backlog 44) |
| FR26 | Each generic judge shall have held-out eval items from its start, and an early migration test shall feed the eval cases of today's method judge through code-kind items. The test shall count only the rules that D464 sorts into the laminar layer, shall never tune a judge on those eval cases, and shall use no call-site judge. | D335, D429, D464, D432, A2 |
| FR27 | The rules shall stand in 3 layers: the laminar rules, which judge abstractions at any scale; the code conventions, which judge forms of code; and the rules of a project. The generic review shall hold only laminar rules. A story shall sort each rule of today's code judges into a layer against the book, and a miss of the generic judge on a rule of the code-convention layer is no miss of the generic review. | D464 |

## Non-functional requirements

| Id | Requirement | Source |
|---|---|---|
| NFR1 | **Cost.** The cost plan of a run shall include the refuter and the verifier, and every graded run shall record its measured cost per call, per run and per planted failure kept against the trial numbers (about $0.025 and about 15k tokens per judge call; $6.44 and 258 calls for trial 2). The realistic spend of E01 is about $25 to $40, and each paid run follows the spending limits of the person who runs the session (INV-12). The generic verifier runs on Opus and its share of the cost is measured in the slice (D471). | A1.1, backlog story 26, OKR-6, OKR-7, D471 |
| NFR2 | **Calls scale with names.** The number of judge calls shall grow with the judgeable items, not with every name, and the cost line shall say "filtered" only where a filter was passed. | D46, A1.4 (lesson of D8) |
| NFR3 | **Variance.** Each generic judge shall be graded by a per-case A/B after the verify stage; a flaky case is expected, and a small body is the lever on variance. | D143, D265, D335 |
| NFR4 | **Haiku-ready.** Each judge body shall be small enough to be a Haiku candidate; a judge moves to Haiku only after it matches Sonnet on held-out items; effort is no lever. | D335 |
| NFR5 | **Hookable, host neutrality.** The release runs in Claude Code and uses the Workflow tool as a thin layer that only starts the calls in parallel, checks their output against a schema and resumes a stopped run; scripts do the plan, the merge, the render and the cost. The files a caller passes and reads, the source and `findings.json`, shall name no construct of 1 host; the steps that start the calls use the Workflow tool as the thin layer of D472. Whether to drop the Workflow tool for another runner is a backlog question. | D472, D435, `.claude/rules/prose.md` section 11 |
| NFR6 | **Generic.** Each rule sentence shall hold for any domain and any kind of abstraction; no client, company, product or repository name of a project shall stand in any file of the initiative. | `.claude/rules/authority.md` sections 5 and 6, `.claude/rules/projects.md` |
| NFR7 | **No silent lookup.** A lookup that finds nothing, such as the parent or the other places of a decision, shall say so in the coverage report and never read as a clean result. | A1.4 (lesson of D3) |
| NFR8 | **Shipped prose.** Every shipped file shall follow `.claude/rules/prose.md`; a new word gets its row in the vocabulary before a shipped file uses it. | AGENTS.md, prose.md section 4 |

## Shared nouns and seams

| Noun | What it is | Major states | Where its record stands |
|---|---|---|---|
| Abstraction item | 1 named whole with its boundary, contents, parent, users, source place and stated limits; it stores no siblings, which come from its parent (D475) | extracted, left out (in the coverage report), judged | the run folder of a review |
| Kind | The class of an item, such as section, service, table or other | — | the kind list (OQ-4) |
| Check record | 1 check of the book with its id, tier, needed inputs, procedure and book sentence | draft, in force, narrowed in scope by a project | the data lines of its check in the judge body (D470) |
| Needed inputs | The fields a judge declares, which decide the items it reaches (D437) | — | the check record |
| Coverage report | The list of stated parts, each entered or left out with its reason | — | the run folder |
| Possible finding | A raise of a judge before the refuter and the verifier | raised, refuted, kept, lowered, combined, rejected | the run folder |
| Finding | A kept possible finding: failure, item, place, optional rule id | kept, left out by project conventions, decided with a reason | the report |
| Project conventions | The narrowings a project sets on a laminar check by check id and scope, and the code conventions it turns off (D465) | — | the project repository |
| Eval document | A fictional document with planted failures and simple forms | — | the eval suite |
| Guide skill | The skill `abstraction-guide` that a writer reads before the work (D473) | gated by OKR-10 | the plugin |
| Review skill | The skill that judges the finished work | — | the plugin |

The seams:

| Outside system or contract | What crosses | Owner of the other side |
|---|---|---|
| The architect workflow of BMad | the call of the guide before writing and of the review at the end; the findings back | BMad; this repository changes it only in `_bmad/custom/` (D435) |
| Any other writing process | the same plain input and result | that process |
| The rubric of the writing process | every check that no failure of the book covers | the writing process (D434) |
| The code review of the plugin | nothing in this initiative; later, its judges migrate | the judge split of the initiative one-shot (D429, D436) |
| The book | every rule and every quote | the book's author |
| The consumer session | a message with the version when a release can design and review architecture documents | the maintainer sends it; Sofia records the promise |

```mermaid
flowchart LR
  W[Writing process, such as the BMad architect] -->|reads before writing| G[Guide skill]
  W -->|finished document, plain input| R[Review skill]
  R -->|findings: failure, item, place| W
  W -->|other checks| RB[Rubric of the writing process]
  B[The book] -->|rules| G
  B -->|rules| R
  R -.->|later, by the judge split| C[Code review]
```

## Journeys

- **UJ-1 — The architect writes and reviews.** The BMad architect starts a design of a change for a shop. It reads the guide (E07), writes the architecture document, calls the review through the plain interface at the end of its workflow (E05, E06), gets findings that name the failure and the section, and fixes each or records a reason; the review runs again (E01 to E03). A finding on a heading of the template it keeps is left out by the project conventions (E02).
- **UJ-2 — The maintainer grades a judge.** The maintainer writes a check record, runs the review on the eval documents (E04), grades the kept findings after the verify stage, runs the per-case A/B, and runs the Haiku test on held-out items (E03); the measured cost is recorded against the trial numbers.
- **UJ-3 — The decider of the consumer session reads the findings.** The decider reads a finding and its check record as evidence, decides a fix or a reason by its own project rules, and leaves every check outside the failures of the book to its rubric.

```mermaid
flowchart TD
  A[Architect starts a design] --> B[Reads the guide, E07]
  B --> C[Writes the document]
  C --> D[Calls the review, E05 and E06]
  D --> E[Coverage report, E02]
  E --> F[Generic judges, refuter, verifier, E01 and E03]
  F --> H{Findings?}
  H -->|yes| I[Fix or record a reason]
  I --> D
  H -->|no| J[Design done]
```

## Capabilities Matrix

| ID | Capability | Owning Epics | OKRs Moved |
|---|---|---|---|
| CAP-1 | **Abstraction item and check records**: 1 item format and 1 check record format | E01, E02 | OKR-3, OKR-12 |
| CAP-2 | **Document extraction with coverage**: 2 trees, no invented names, stated limits, coverage report | E01, E02 | OKR-3, OKR-4, OKR-7 |
| CAP-3 | **Generic judges**: 1 question per call, matched by needed inputs | E01, E03 | OKR-1, OKR-2, OKR-6, OKR-8, OKR-9 |
| CAP-4 | **Generic refuter, verifier and report** | E01, E03 | OKR-1, OKR-2, OKR-6 |
| CAP-5 | **Eval documents** with planted failures, simple forms and 1 plan outside software | E01, E04 | OKR-1, OKR-2, OKR-5 |
| CAP-6 | **Review skill and plain interface**, with its name and trigger | E05 | OKR-11 |
| CAP-7 | **BMad hook** through customization only | E06 | OKR-11 |
| CAP-8 | **Guide skill** | E07 | OKR-10 |
| CAP-9 | **System-scale rules** of correctness and performance | E08 | OKR-1 (later) |

## Epic map and release slices

This map is provisional. Sofia reworks the epic and story tickets from this PRD and from Winston's architecture, so each epic names the current epic folder it draws on.

### E01: Thin slice, Prediction Failure end to end

CAP-1, CAP-2, CAP-3, CAP-4, CAP-5 (thin). It delivers, for the maintainer, the check record format, the Abstraction item, the document extractor on the eval documents, at least 1 per architect template (D467), the generic Prediction Failure judge, the generic refuter and verifier (on Opus, D471), and the report with its coverage report derived by script (D471), plus the migration test on the eval cases of today's method judge. The slice runs no screen and its findings carry no fix field (D471). Checked when 2 of 3 graded runs that read a held-out part no tuning reads keep the planted Prediction Failures with 0 invented-name findings and record their measured cost (D476). Moves OKR-1, OKR-2, OKR-3, OKR-6, OKR-12. Needs nothing from another epic. Draws on epic-abstraction-model, epic-generic-judges (story of the run), epic-eval-documents.

Saved for this epic: the migration test feeds the method judge's eval cases through code-kind items and checks whether the generic Prediction Failure judge finds what today's method judge finds on the rules of the laminar layer; it adds no call-site judge and never tunes on those eval cases (D464, D432).

### E02: Full extraction and coverage

CAP-1, CAP-2. It delivers every part kind of a markdown document into both trees, the stated limits, the change mark of a modified part, and the coverage report, with template headings left out by project conventions. Checked when the coverage report lists 100% of the stated parts of each eval document. Moves OKR-3, OKR-4, OKR-7. Needs the item and record formats of E01. Draws on epic-extraction-and-coverage.

### E03: The remaining generic judges

CAP-3, CAP-4. It delivers the judges of Incomplete Mental Model, Working Memory Overload, Compression Failure (the book's question) and Unnamed Part Failure (among the children of 1 parent, by D428), each with held-out items. Checked when each judge passes its per-case A/B after the verify stage. Moves OKR-1, OKR-2, OKR-8, OKR-9. Needs E01 and E02. Draws on epic-generic-judges.

### E04: Eval documents

CAP-5. It delivers fictional architecture documents in the templates of the architect of BMad, at least 1 per template, with a planted failure in each part kind, 1 planted table-name failure, the forms the book calls simple, a held-out part, and 1 plan outside software, such as a house floor plan (D467). Checked when each planted failure and each simple form has its expected or forbidden line. Moves OKR-1, OKR-2, OKR-5. Grows beside E01 to E03. Draws on epic-eval-documents.

### E05: The review skill, its interface, name and trigger

CAP-6. It delivers the review skill with the plain interface, a name that passes the host rules by a check at no model cost, and a description that triggers on the prompts of a writer of a technical document. Checked when a process outside BMad calls the review on an eval document and reads its result. Moves OKR-11. Needs E01 to E03. Draws on epic-skill-and-trigger.

### E06: The BMad hook spike

CAP-7. It delivers the design and 1 trial of the hook into the architect workflow of BMad, through `_bmad/custom/` only, before the release. Checked when the architect calls the guide and the review on 1 fictional brief. Moves OKR-11. Needs E05. Draws on epic-design-guide (story of the hook).

### E07: The guide skill

CAP-8. It delivers the guide skill and its A/B: the architect writes 1 fictional brief with and without the guide, and the review counts the findings. Checked by OKR-10; the guide joins the first release only if the A/B shows fewer findings. Needs E05 for the count. Draws on epic-design-guide.

### E08: System-scale rules (later)

CAP-9. It delivers the rules of the book that reach a system: Have a Single Owner across modules, Validate at the Boundary at the edge of a system, Fail Fast per request, the threshold set by the business, and loops of calls between services (backlog story 111, D434). After the first release.

Release slices:

| Slice | Holds | Gate |
|---|---|---|
| Slice 1, the thin slice | E01 | graded run of E01, measured cost recorded, migration test recorded |
| First release | E01 to E06; E07 only if OKR-10 passes | OKR-1, OKR-2, OKR-3, OKR-4 at Passable; the hook tried (E06); the version move and the message to the consumer session |
| Later | E08; judges bound to a kind of code; the migration of the code judges by the judge split | each by its own ruling or ticket |

E01 comes first, because the trials show that extraction and invented names, not the judges, decide the result, and a thin slice measures both with 1 judge before 5 judges multiply the cost. The epic John is least sure of is E07, because no input shows yet that a guide can be short enough to help the writer.

## Deferred decisions and risks

Each item marked OPEN is not decided by any ruling; this PRD does not decide it.

| Id | Decision or question | Status | Who settles it | Needed by |
|---|---|---|---|---|
| OQ-1 | Reuse the merge, the render and the rest of the engine of the code review, or build a new engine | RULED, D474: a new engine beside the code review, written once as the target that the code review migrates onto at the judge split; no file of the code review is copied or changed | — | E01 |
| OQ-2 | The names of the 2 skills | RULED, D473: the review is abstraction-review and the guide is abstraction-guide; the vocabulary rows are owed | Sofia records the rows | E05 |
| OQ-3 | The design of the BMad hook, within D435 | OPEN (spike) | Winston, tried in E06 | the release |
| OQ-4 | The field set of the Abstraction item beyond the limits field, and the kind list beyond other | OPEN (PROPOSED in the brief) | Winston | E01 |
| OQ-5 | The check record format, and the split of backlog 84 into this initiative | RULED, D470, for the record (a block of data lines in the judge body, ids by D462); the split of backlog 84 stays OPEN | Sofia for the split | E01 |
| OQ-6 | The guide as a core plus topic slices, and whether it can be short enough | OPEN (PROPOSED) | Winston; the A/B of E07 decides the release | E07 |
| OQ-7 | Keep the screen of the code review in the generic pipeline, with the `needs` match in place of part of it | RULED for the thin slice, D471: no screen; OPEN for the later Compression Failure check, which needs a cheap gate of its own | Winston | E03 |
| OQ-8 | Where a specific rule clears a generic finding: in the refuter and verifier (ruled, D436) and also in the merge | OPEN for the merge (PROPOSED) | Winston | E03 |
| OQ-9 | The model of the generic verifier; D135 rules Opus only for the code verifier | RULED, D471: Opus, with its cost share measured in the slice | — | E01 |
| OQ-10 | Whether the item id stays stable after an edit of the document between 2 runs | OPEN | Winston | E02 |
| OQ-11 | How the writer records a reason against a finding of a document; D273's decided input is not ruled for documents | OPEN | the maintainer | E05 |
| OQ-19 | Whether the Workflow tool is dropped for another runner after the release | OPEN, backlog question (D472) | the maintainer | after the release |
| OQ-12 | Which candidates leave the first release: the Working Memory Overload and Compression Failure judges, the topic slices of the guide, the trigger eval | OPEN | the maintainer | before E03 |
| OQ-13 | The bands of every OKR | OPEN (John's proposal) | the maintainer | E01 |
| OQ-14 | The cost compare: plan estimates of the trials against measured cost with the verify stage | OPEN | the maintainer | E01 |
| OQ-15 | The source of the current contents of an existing part that a document modifies, or a partial mark only | OPEN | Winston | E02 |
| OQ-16 | Whether a table gets its own kind, given the 1 low finding of R3 in trial 2 | OPEN | Winston, with the eval of E04 | E02 |
| OQ-17 | The reframe of story 4.6 as Unnamed Part Failure among the children of 1 parent | RULED, D428 (FR15); the ticket story-the-unnamed-part-failure-judge-among-the-children-of-1-paren exists, and Sofia keeps it | Sofia | E03 |
| OQ-18 | The message to the consumer session with the release version | OWED | Sofia records it; the maintainer sends it | the release |

Risks to the whole:

| Risk | Level | What is done |
|---|---|---|
| Extraction loses or invents, so the review reports the extractor | high | INV-3, INV-4, FR6, FR8; E01 measures it first (OKR-3, OKR-4) |
| Precision on documents is unmeasured: the 44 kept findings of trial 2 were never graded against a reference | high | E04 gives graded documents; OKR-1 and OKR-2 |
| Cost grows: 1 question per call and many-to-many matching raise the calls per item | medium | NFR1, NFR2; E01 measures the cost of 1 judge first, with a realistic spend of about $25 to $40 and each paid run under the spending limits of the person who runs the session; OKR-6, OKR-7 |
| 1 business rule stated in several sections reads as several copies in the code | medium | D469: the finding says the document states 1 decision in several sections; a finding on the design stands only where the document gives the decision to 2 or more named parts |
| A loose declaration of needed inputs sends judges items they cannot judge | medium | a test per judge of the items it reaches on the eval documents, at no model cost (A5.1) |
| Taste the book does not state: counts, depth with no forecast, 1 dimension across parents | medium | INV-7, FR15, never-list of the scope |
| Prediction Failure with no contents judges names by taste | medium | INV-9, FR11 |
| 2 refuter and verifier pairs drift apart until the judge split | medium | the sentences that both pairs share stand word for word in both pairs, and the checklist reports a difference (A5.1, D475); OQ-8 |
| New judges vary between runs | medium | NFR3; OKR-8 |
| The reach of the book to the structure of a document and to things outside software rests on "any named whole", and the book's illustrations stop at rooms, menus, kitchens and cars; a planet does not appear in the book | low to medium | D426 rules the reach; the plan outside software in E04 tests it; illustrations stay illustrations |
| The guide does not pay | medium | OKR-10 gates the guide; the review ships without it |

## Calls made with no person present

- The BMad template `prd` was used, because the work is 1 initiative with several capabilities that share the Abstraction item, the check records and the invariants.
- The template keeps requirement ids out of an initiative PRD; this PRD holds FR1 to FR27 and NFR1 to NFR8 because the caller asked for them, and adds the sections Functional requirements, Non-functional requirements and Calls made. The lint of the template passes with 3 advisory warnings on sentence length and on the book name Fail Fast, which stay.
- The success measures stand as OKRs with 3 bands, as the template asks; every band is John's proposal, because no person was present to answer first (OQ-13).
- The OKRs are read on eval documents, not in production, because no production use exists before the release.
- The epic map is provisional and names the current epic folders it draws on, because Sofia reworks the tickets after Winston.
- The thin slice became its own epic, E01, because the brief asks for it first and the template wants each epic to be a vertical slice a person can see working.
- The BMad hook spike became its own epic, E06, apart from the guide, because D435 needs the hook for the review before the release, even if the guide does not ship.
- No candidate was cut from the first release; the candidates stand as OQ-12, because the template says to cut nothing headless.
- The consumer session is named only as "the consumer session", because its name is not needed and this file publishes.
- The decider of the consumer session is a user who reads the check records as evidence, never authority, as the caller framed it.
- Only quotes that the book report verified on 1 manuscript line are used.
- The maintainer's word "planet" is kept as the goal of D426, and the book report's note that the book does not show it is carried as a risk.

## Assumptions

- `[ASSUMPTION: the bands of OKR-1, OKR-6, OKR-7, OKR-8, OKR-9, OKR-10, OKR-11 and OKR-12 are proposals; affects the OKRs section and OQ-13.]`
- `[ASSUMPTION: an eval architecture document of about the size of the trial document is a fair base for OKR-7; affects OKR-7 and OQ-14.]`
- `[ASSUMPTION: the plan estimates of the trials track measured usage within the margin of the skill run-eval, apart from the left-out verify stage; affects NFR1, OKR-6, OKR-7.]`
- `[ASSUMPTION: the Working Memory Overload and Compression Failure judges can run on a document, because their inputs (visible dependencies, the shared purpose of a group) can stand in a document; affects FR12, E03, OQ-12.]`
