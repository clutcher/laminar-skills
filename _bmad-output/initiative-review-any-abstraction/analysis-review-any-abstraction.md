---
title: "Analysis: review any abstraction by the simplicity rules of the book"
type: analysis
author: bmad-agent-analyst
status: draft
created: 2026-12-09
updated: 2026-12-10
sources: [docs/records/decisions.md, _bmad-output/initiative-review-any-abstraction/initiative-review-any-abstraction.md, _bmad-output/backlog/]
---

# Analysis: review any abstraction by the simplicity rules of the book

## Table of Contents

- Summary
- Calls made with no person present
- 1. The evidence of the 2 shape trials
- 2. The prior issues of the review judges that the generic judges should solve
- 3. Triage of the related tickets
- 4. The consumer request
- 5. Risks, unknowns and the rulings on the questions for the maintainer

## Summary

The initiative is worth doing, and the evidence says where it can fail. The 2 shape trials on an architecture document of the project show that the judges find real defects in a design document once its content enters the model (44 kept findings in trial 2 against 5 in trial 1), but the extraction decides almost everything: what the extractor drops is never judged (trial 1 dropped the endpoints, the tables, the flows and the rules), and what it invents is judged as if the document said it (about 7 of 44 kept findings in trial 2 rest on names the operator invented). The generic pipeline therefore stands or falls on an extractor that keeps every stated part and invents none, with a coverage report before any judge runs; D433 now rules that the extractor invents no owner and that each item carries the limits its source states. The prior issues of the code judges (body size and variance by D335, the direction line by D431, invented names by D292, code-only inputs by D191) argue for the planned form of the generic judges: 1 natural question per call, a procedure per rule record, inputs declared per rule, which D437 now rules for the matching of judges to items. The maintainer answered the 10 questions of section 5 on 2026-12-10, recorded as D431 to D437. Evidence is labelled as such below; every estimate is tagged `[ASSUMPTION: ...]`.

## Calls made with no person present

- No facilitation template of BMad fits an evidence analysis of an initiative already committed (opportunity, brief and business case decide whether to start), so this document uses the analyst's own sections: evidence, prior issues, triage, request mapping, risks and questions.
- The consumer session is named here only as "the consumer session", because its session name is not needed to read the analysis and this file publishes.
- The triage below is a proposal for each ticket, not a decision; Sofia (Product Owner) and the maintainer rule on it. Where a ruling of D431 to D437 settles a row, the row says so.
- The decisions record holds no entry on moves of a judge to Haiku beyond D335, none on misfires as a class, and none on cost per call; for these the analysis uses D335, D191, D265, D135 and the trial numbers, and says so where it does.
- The cost per call is derived from the plan estimates of the 2 trials, not from measured usage, because the brief gives only plan estimates.
- 1 finding on the existing tickets is added beyond the brief: the question of story 4.4 (Compression Failure) is not the book's question.
- The answer to Q2 (release split) has no entry of its own in the decisions record; section 5 gives it as the maintainer's answer.

## 1. The evidence of the 2 shape trials

### 1.1 Counts

| Measure | Trial 1 (section 5 of the shape model only) | Trial 2 (6 candidate extraction rules R1 to R6) |
|---|---|---|
| Judge calls | 62 | 258 |
| Plan estimate | $1.57 | $6.44 |
| Subagent tokens | about 0.92M | about 3.96M |
| Plan cost per judge call | about $0.025 | about $0.025 |
| Tokens per judge call | about 15k | about 15k |
| Module judge calls | 18 | 46 |
| Class judge calls | 15 | 46 |
| Prevention judge calls | 15 | 64 |
| Variable judge calls | 14 | 45 |
| Method, decision, performance judge calls | 0, 0, 0 | 18, 14, 25 |
| Kept findings | 5 (all naming or grouping) | 44 (20 high, 23 moderate, 1 low) |
| To consider | 0 | 1 |
| Rejected by the verifier | 1 | 6 (and 7 lowered) |
| Kept findings per judge call | about 0.08 | about 0.17 |
| Plan cost per kept finding | about $0.31 | about $0.15 |
| Prevention kept | 0 of 15 calls | 7 items |

The per-call cost is flat across the trials, so cost grows with the number of items the extractor produces; the yield per call doubled, so trial 2 was the cheaper review per kept finding. `[ASSUMPTION: plan estimates track measured usage within the margin the run-eval skill states; backlog story 26 says the cost plan left out the verify workflow, so the real cost is higher by the refuter and verifier calls.]`

### 1.2 Defect classes found, in shop words

| Class | Book failure | Trial | Note |
|---|---|---|---|
| A field named for a list that holds per-item summaries | Prediction Failure | 1 and 2 | stated in the document |
| A discount field with no kind word (amount or rate) | Prediction Failure | 1 and 2 | stated in the document |
| An order type carrying shipment and discount fields flat | Unnamed Part Failure | 1 and 2 | stated in the document |
| 1 rule (when an order counts as closed) in 3 places | Incomplete Mental Model | 2 | found by the decision judge; the strongest single finding |
| Business rules placed in edge classes (controller, storage adapter, export adapter, access check) | Unnamed Part Failure, Incomplete Mental Model | 2 | 4 places |
| A sort field as free text where 10 values are allowed | correctness prevention | 2 | 1 cause, 5 items |
| A paged result that also carries totals ignoring the page filter; a search port that also holds a summary and a customer list | Prediction Failure, Unnamed Part Failure | 2 | stated in the document |
| An error response that allows a link on error kinds that never have one | correctness prevention | 2 | needs a type or a type note |
| Shortened constants for source systems and feed kinds | Prediction Failure | 2 | 8 items |
| Field names that predict less than they hold | Prediction Failure | 2 | several |
| A copied completion notifier that gives no count of refused rows the finish step needs | gap in the document | 2, before any judge | exposed by extraction rule R4 alone |

### 1.3 What the trials show

- Extraction is the bottleneck, not judging. In trial 1, 5 findings came from the only 2 forms that entered the model (an API schema and the folder tree); the architecture decisions, the endpoints, 4 tables, the sequence and state flows and a pseudo-logic status rule were dropped, and the operator met 13 choices section 5 does not cover. With R1 to R6 the same judges kept 44. The judges were not the limit; what they were shown was.
- Stated limits need a place in the model. Prevention went from 0 kept of 15 calls to 7 items once R1 carried the limits that the document stated in field comments. D433 rules that each Abstraction item carries a field for the limits its source states.
- Invented names cost precision. R2 (each endpoint or query becomes a method of an entry class) and R4 (prose rules and pseudo-logic become a method body on an owner) made the operator invent about 20 class and method names by repository precedent, and about 7 kept findings (about 16% of 44) judged that invented code: a validator that also checks paging, a "finish" method, a local named for the first order-by term, a parameter broader than used, an unread parameter and an unnamed batch loop. They are not defects of the document. This is the same failure D292 ruled out for the code review ("A finding names only names that stand in the code or the rule"), now at the extractor, and D433 rules that the extractor invents no owner.
- R4 is still worth keeping in another form. The 1 real gap found before any judge ran came from R4, and the Incomplete Mental Model finding on the order-closed rule needs the rule placed somewhere. By D433 a rule the document states with no owner stays its own item under each section that states it, with no invented owner and no invented body.
- R3 (tables as classes) gave little: 1 low finding, rejected by the verifier. The tables of a document hold names that D293 rules are names, but in trial 2 the class framing added calls and no kept finding. `[ASSUMPTION: 1 document is too small a sample to drop tables; the eval documents should hold 1 planted table-name failure.]`
- Which judges opened. Trial 1 opened module, class, variable and prevention; trial 2 added method, decision and performance. The 2 judges of entry points and input checks (entry boundary and validate at the boundary) never opened in either trial, because the review filter excludes them in shape mode (defect D4). A document of endpoints is exactly where those 2 questions belong; D437 rules that a judge reaches every item whose kind and fields give the inputs its rule needs, so the generic pipeline has no mode filter to inherit.
- The verifier earns its cost. In trial 2 it rejected 6 and lowered 7 of 51 possible findings, which matches D265: a raise the verifier rejects is the pipeline working, and a judge ships on its grade after the verify stage.

### 1.4 The 8 script defects of shape mode

| Id | Status | Defect | Effect on the generic pipeline |
|---|---|---|---|
| D1 | confirmed | A leaf folder given only as a child is counted as a file | Same risk in any tree of items: a kind must come from the item, never from its place in the tree |
| D2 | confirmed | The existing members of a modified class are not read from the repository | A document that modifies an existing part needs its current members, else every judge sees a partial boundary; the generic extractor needs a source for the current state or marks the part partial |
| D3 | confirmed by mechanism | The module root reads none under a created module root, so decision place lists say "no module found" | The Incomplete Mental Model question needs the whole tree; a lookup that fails silently looks like a clean result |
| D4 | confirmed | The entry-boundary and validate-at-the-boundary judges are excluded in shape mode | The binding of a judge to an item comes from the inputs the rule needs, never from a mode filter, as D437 now rules |
| D5 | confirmed | A folder with no file still gets a module judge call and is missing from its parent's file list | An empty parent wastes a call and hides itself from its siblings; the coverage report should show both |
| D6 | confirmed | The class text does not mark which methods are unchanged | A judge cannot tell what the change adds; the generic item needs a change mark per part |
| D7 | not confirmed, trace owed | A decision place list missed a sibling holding the same rule and included an unrelated field (match by name stem) | A name-stem match is the wrong tool for "does this decision live elsewhere"; a generic Incomplete Mental Model judge should read the tree, not a stem list |
| D8 | confirmed | The cost line says "filtered" with no filter passed | Cosmetic, but a cost line that misleads makes the spending rules harder to apply |

These are defects of the code review's shape mode, which D429 keeps unchanged in this initiative; each carries a design lesson for the Abstraction item and the binding of judges, listed in the right column.

## 2. The prior issues of the review judges that the generic judges should solve

| D-number | Prior issue, in 1 line | What the generic judges should do |
|---|---|---|
| D335 | Bodies of many rules hit the size limit and vary between runs; today's judge bodies run from about 1,000 to about 5,100 words, and the 4 largest (method, decision, module, class) are about 5,000 each | 1 natural question per call, so a failure stays local to 1 check and can be fixed and tested alone |
| D335 | A move to Haiku is allowed only after a check matches Sonnet on items it was not tuned on; no judge has moved (all 21 judge and screen agents run on Sonnet, the verifier on Opus) | Write each generic judge small enough to be a Haiku candidate, and keep held-out items per judge from the start, so the Haiku test is possible |
| D335 | Effort is no lever | Measure only wording and model, never effort, in the A/Bs of the generic judges |
| D143 | Judge variance leaves some eval cases flaky by nature; a full suite is a smoke test within 3 cases of the last | Grade each generic judge by a per-case A/B, and expect flakes; a small body is the lever on variance, not a 3-of-3 bar |
| D431 | The direction line of a finding names 1 of several directions and is often misread | Ruled: a finding of the generic review carries no direction line and reports the cognitive failure only (D431, D427); the code review's line stays with its own discussion |
| D292 | Findings invented names and sent the reader to code that does not exist | Ruled for the extractor too: it invents no owner, and a rule with no owner stays its own item under each section that states it (D433) |
| D58 | The method judge works because it compares only what the name claims, prediction first | Make each rule record a procedure with that order, not a bare question |
| D145 | Limiting clauses (the conditions that clear or cap a finding) were not moved generically into the rules entries; each limit is decided alone or covered by 1 principle in the verifier | A rule record holds only the limits the book states for that rule; the new generic refuter and verifier keep the limiting clause as part of their method (D436) |
| D72 | Body headings said the same thing twice, and a type a platform forces into each service drew a full finding | 1 fixed form for every rule record; a part a template or platform forces is a low finding at most, which D430 already applies to template headings |
| D191 | A judge built from the habits of 1 stack misfires on every other stack; judges joined shape runs only where the model holds what they read | Ruled: each judge declares the inputs its rule needs, and the pipeline sends it every item whose kind and fields give them, never by a 1-to-1 map of kinds, a mode or a stack (D437) |
| D107 | The verb rule of method names narrows the book and is code-only | Keep narrower code rules out of the generic records; the judges bound to a kind of code come after the first release, which ships the generic judges only (D432) |
| D164 | A finding judged by adherence to a pattern reported shapes that cost no reader | Every generic finding names its cognitive failure, by `.claude/rules/authority.md` section 4 |
| D67 | A schema is judged from the schema alone, as its reader sees it | A schema written in a document is judged from what the document states, with no implementation assumed |
| D46 | Every field as an item cost calls and found nothing where a name only restates its type | Keep the item filter in the extractor, so calls scale with judgeable names, not with all names |
| D14 | A finding on a boundary never stops the checks inside it | Judge every level of the 2 trees; no outer finding skips inner items |
| D47 | The same finding at several boundaries stays several findings | Merge by abstraction and rule id, never by data name |
| D71 | The verifier keeps, lowers, combines or rejects | Ruled: the generic review gets a new verifier and a new refuter that keep this method and read a place of any source, such as a section and its lines; the code ones, tied to whole code files with line numbers, patch mode, covered paths and about 20 code-only rules, stay until the judge split (D436) |
| D135 | The verifier stays on Opus, the costliest call of a run | D135 rules the code verifier; the model of the new generic verifier is not ruled, and the reason of D135 (another model reads evidence with other habits than the judge) argues for Opus there too; the saving of the generic pipeline comes from small judge calls |
| D154 | 6 bodies still ask for a summary under 25 words, the others for 1 short sentence | Write 1 output form for every generic judge from the start |
| D265 | A raise the verifier always rejects is the pipeline working; a judge ships on its grade after the verify stage | Grade the generic judges after the verify stage, not on raw raises |
| D273 | A tool that matches findings across runs matches on the check id and the abstraction | The rule id of the record is the check id where it exists; by D436 the rules reach the refuter and the verifier as text with the id as an optional label, so they work with and without ids; the item id must be stable across runs of 1 document |
| D198 | Depth needs a forecast of change that no review judge reads | Keep depth out of the generic review; it stays a design-skill judge, which the guide can teach |
| D23 | A deployable that reads a table another deployable owns is an Incomplete Mental Model at system scale, and no shipped judge reads it | A document that names 2 writers of 1 table can raise it with the generic Incomplete Mental Model judge, once the item holds the users of a table |
| D184 | The design skill takes free text, a plan and the codebase as inputs; the codebase render is owed | The Abstraction item is the natural form of all 3 inputs, which links this initiative to that owed fix |

Cost per call has no ruling of its own. The trials give about $0.025 and about 15k tokens per Sonnet judge call by plan estimate, and backlog story 26 records that the plan leaves out the verify workflow. `[ASSUMPTION: a judge body of about 1,000 words instead of about 5,000 cuts the fixed part of each call, so a generic judge call costs less than today's, but the number of calls per item rises with 1 question per call, and by D437 1 item can reach many judges; whether the total falls is unmeasured and should be the first measure of the thin slice.]`

## 3. Triage of the related tickets

Proposals only; each needs the ruling of Sofia and the maintainer, except where a row names a ruling.

| Ticket | Proposal | Reason |
|---|---|---|
| Backlog 66, Forms the design model does not hold | Split: fold the "schema written in a document" part into epic extraction-and-coverage; keep the rest (framework wiring files, data flow outside 3 languages, an outside interface) in the backlog | Trial 2 met its reopen condition for an API schema, and the document extractor is where a schema enters; the rest is code-review work |
| Backlog 44, Table and column names judged as names | Link; add 1 planted table-name failure to the eval documents | D293 rules them names, but trial 2 gave 1 low rejected finding, so the evidence is thin for its own work |
| Backlog 56, The decision judge in shape mode | Link, keep apart | Trial 2 is evidence that the question pays in a document (the order-closed rule in 3 places), but the ticket is about code shape runs; the generic Incomplete Mental Model judge covers documents |
| Backlog 70, Shape-run gaps | Keep apart | Code shape-run defects of the self-check; no bearing on documents |
| Backlog 25, Module judge on unchanged children of a modified folder in shape mode | Keep apart, link to defect D5 | Code shape mode; the lesson (an unchanged part is context, not a target) goes into the change mark of the item |
| Backlog 24, The owned-data rule of the entry-boundary judge | Keep apart | A code-entry rule; its system form belongs to story 111 |
| Backlog 50, The codebase as an input of the design skill | Link | The render it asks for is a third extractor into the Abstraction item; build it after the item exists, not in this initiative |
| Backlog 84, A redo of the conventions architecture | Split: fold "rules as data with ids and tiers" into this initiative as the rule-record story; keep the conventions hook, the validation command and the code-style side in 84 | The rule record is the spine of the generic judges, the guide and the project conventions; building it twice risks 2 formats; by D436 the new refuter and verifier read the id only as an optional label, so the record does not block them |
| Backlog 111, The system-scale rules of correctness and performance | Ruled: becomes a later epic of this initiative (D434) | 4 book rules reach a system, but none is needed for the thin slice |
| Backlog 3, A deployable that reads another deployable's table (D23) | Link | The consumer's "2 writers of 1 table" row is this rule in a document; the generic Incomplete Mental Model judge can raise it there |
| One-shot epic judge-split, story 1 | Link, keep apart (already noted by D429) | The code judges migrate later, and by D436 the code refuter and verifier move with them; the generic judges must keep held-out items so the migration test of D429 can run |
| Script defects D1 to D8 | Keep apart: 1 new backlog story for shape-mode defects, D7 with its trace | D429 keeps the code review unchanged here; the design lessons are already carried in section 1.4 |
| Story 4.6, The Single Level of Abstraction judge inside 1 parent | Reframe as Unnamed Part Failure among the children of 1 parent (D428) | Framed by a principle, it breaks `.claude/rules/authority.md` section 4 |
| Story 4.4, The Compression Failure judge | Rewrite its question | Its question ("does the name of the whole hide a part that the reader needs to know") is not the book's; the book asks "Does this code group into recognizable steps, or does every line demand equal attention?", and its input is the purpose a group of parts shares |
| Story 4.1, The Prediction Failure judge | Add 1 condition | The book question needs the internals; where a document gives none, the judge returns no finding, because an absence is no defect; by D437 the judge declares the internals as a needed input, so an item without them never reaches it |
| Story 4.7, The run of the generic review from the model to the report | Drop its open question on the direction line, and name the new refuter and verifier | D431 rules no direction line; D436 rules a new generic refuter and verifier |

## 4. The consumer request

The consumer session asks for (1) rules to design what architecture documents state, applied by the architect agent while writing, and (2) a review of the finished document whose findings the agent can fix or record a reason for. Its documents are the 7 architecture templates of BMad Method 7.2.1 plus the architecture rubric BMad already applies.

| Need or gap | Status | Ground |
|---|---|---|
| Design rules before writing, applied by the architect | RULED: a design guide as its own skill (D432); its form as core plus slices PROPOSED | D426, D432 |
| A review of the finished document | RULED: a review as its own skill, generic judges only in the first release | D426, D429, D432 |
| The architect calls both at its own steps | RULED: both skills take a plain input and return a plain result that any process can call; the hook into the BMad architect is designed and tried before the release, through the customization of BMad only | D435 |
| Findings the agent can fix or record a reason for | PROPOSED; the finding carries the failure and no direction line | D427, D431; a reason recorded against a rule id follows D273's decided input, not yet ruled for documents |
| The document's own structure | RULED | D426, D428 |
| Template headings kept by a project | RULED | D430 |
| Module and service boundaries | RULED | D426 |
| Direction of dependencies | RULED, as an Incomplete Mental Model or Unnamed Part Failure only | D426, D427; a cycle check is a design-skill script today (D191), not a generic judge |
| Ownership of decisions | RULED | D426, D427 (the failure, not the fix) |
| Naming inside a schema written in a document | RULED | D426, D67 |
| Limits a document states, such as a maximum count | RULED: each item carries the limits its source states | D433 |
| Contracts and input checks at a boundary | RULED: a later epic of this initiative | D434, story 111 |
| Failure handling of outside calls | RULED: a later epic of this initiative | D434, story 111 (Fail Fast per request) |
| Performance thresholds | RULED: a later epic of this initiative | D434, story 111 (the threshold set by the business) |
| Data schemas: 2 writers of 1 table, no copy of another service's data | RULED in scope, as a failure of the book | D434; an Incomplete Mental Model at system scale, by D23 and the book |
| Data schemas: keys and owners | RULED: the owner question in scope as a failure of the book; the key choice with the rubric | D434 |
| Data migrations: phases, parity checks, rollback | Out of scope, RULED | D434; stays with the rubric of the writing process |
| Contract versioning | Out of scope, RULED | D434 |
| State and flow models | RULED: in scope only where a failure of the book applies, such as their names and the owners of their transitions; their completeness stays with the rubric | D434 |
| AI-call boundaries | RULED: in scope only where a failure of the book applies, such as naming and ownership; prompt and safety design stays with the rubric | D434 |
| Stack, deployment, observability, cost, security standards | Out of scope, RULED | D434; stays with the BMad rubric, as the consumer suggests |
| A message to the consumer session when a release can do this | OWED | Recorded in the brief; Sofia records it in the initiative notes |

## 5. Risks, unknowns and the rulings on the questions for the maintainer

### 5.1 Risks

- Extraction loses or invents (high). Trial 1 shows loss and trial 2 invention; a review that judges an extractor's guesses reports the extractor. Mitigation: a coverage report before any judge (story 3.2), the extractor rule of D433 against invented owners, and eval documents that plant 1 failure in each part kind.
- Precision on documents is unmeasured (high). The 44 kept findings of trial 2 were not graded against a reference, so their real precision is unknown beyond the about 7 judged invented. `[ASSUMPTION: most of the rest are true, because their classes match the book's failures.]`
- Taste the book does not state (medium). The book report names 3 traps: forcing 1 naming dimension across parents (ruled out by D428), hard counts of sections or components, and depth with no forecast of change. A generic judge that counts or judges depth goes past the book, and D434 limits the review to failures of the book.
- Prediction Failure with no internals (medium). Many architecture documents name a service and stop; the judge must stay silent there, or it judges names by taste. By D437 the judge declares the internals as a needed input, so the matching keeps such an item away from it, provided the extractor leaves the internals empty rather than guessing them.
- Cost growth (medium). 1 question per call multiplies calls per item, and by D437 1 item reaches every judge whose inputs it holds; the trials grew calls 4 times from extraction alone. The total may rise before it falls.
- 2 refuter and verifier pairs (medium). By D436 the generic review gets its own refuter and verifier beside the code ones until the judge split moves the code review onto the generic pipeline; the method they share can drift between the 2 pairs in the meantime. Mitigation: 1 shared statement of the method that both pairs cite, and the migration of the code pair named in the judge-split story.
- A matching that is too wide (medium). D437 sends a judge every item that gives its inputs, and an item of kind other reaches every judge whose inputs it holds; a loose declaration of inputs sends judges items they cannot judge, which costs calls and raises misfires. Mitigation: a test per judge of the items it reaches on the eval documents, at no model cost.
- Variance of new judges (medium). Small bodies vary less by D335, but no generic judge exists yet, so the first eval suites will show flakes that D143 accepts and that can still mislead a wording decision.
- Book reach for document structure (low to medium). The book never names the structure of a document as a review target; the reach rests on "any named whole" and on the text research the book cites, which D426 rules but a reader may contest.

### 5.2 Unknowns

- Whether the guide can be concise enough to help the architect; the planned A/B is the only check, and by the answer to Q2 it decides whether the guide joins the first release.
- Whether a generic Prediction Failure judge with a call-site judge finds what today's method judge finds (the migration test of D429).
- The real per-run cost of a generic review of 1 architecture document, the new refuter and verifier included.
- Whether the stable item id survives an edit of the document between 2 runs, which D273 needs for decided findings.
- The model of the new generic verifier, which D436 does not name.
- How the hook into the BMad architect works through its customization alone, which D435 requires to be designed and tried before the release.

### 5.3 The questions for the maintainer and their rulings

Each question is put in a shop domain where it touches a domain object.

Q1. Reuse the review's scripts or build a new engine (the main design question). Ruling (D436): the generic review gets a new refuter and a new verifier. They keep the method of the code ones (the claim as a test, the line that decides, the limiting clause, a defect outside its abstraction) and read a place of any source, such as a section and its lines. The rules reach them as text in their file, with the stable id of a rule as an optional label, so they work with and without ids. The code refuter and verifier, which are tied to code (whole code files with line numbers, patch mode, covered paths, about 20 code-only rules in the verifier), stay until the judge split moves the code review onto the generic pipeline. The merge and the render are not named by D436 and stay a design question for the architecture document.

Q2. Release split. Answer of the maintainer (no preference stated, no entry of its own): the review ships first, and the guide joins the first release only if its A/B shows fewer findings on the fictional brief.

Q3. 1 skill with 2 modes or 2 skills. Ruling (D432): 2 skills, a design guide that a writer reads before the work and a review that judges the finished work. The first release ships the generic judges only, because a document holds no call sites, arguments or literals; the judges bound to a kind of code come later, and both kinds stand in the end. The names of the skills stay open; the vocabulary retired "plan check".

Q4. The direction line. Ruling (D431, DECIDED): a finding of the generic review carries no direction line and reports the cognitive failure only, by D427. The direction line of the code review stays with its own discussion.

Q5. What the extractor may do with a rule that has no owner in the document. Example in a shop domain: the document says "an order counts as closed when every shipment is delivered" in 3 sections and names no owner. Ruling (D433): the extractor invents no owner, such as an order status service with a method that derives the status; the rule stays its own item under each section that states it, so the decision judge sees it in each place and no judge sees code that does not exist.

Q6. The consumer's gap rows outside the clear reach of the book (data schemas, data migrations, contract versioning, state and flow models, AI-call boundaries). Ruling (D434): the generic review reports a gap only where a failure of the book applies, such as 2 writers of 1 table or a misleading name in a state model; every other check stays with the rubric of the writing process.

Q7. The system-scale rules (story 111). Ruling (D434): they become a later epic of this initiative.

Q8. The split of generic and specific judges by kind. Ruling (D432, D437): both kinds of judge exist in the end, and generic judges are enough for the architect goal. The matching is never a 1-to-1 map of kinds: each judge declares the inputs its rule needs, such as a name and contents, a parent and siblings, or call sites, and the pipeline sends it every item whose kind and fields give those inputs; 1 judge serves many kinds, 1 kind reaches many judges, and an item of kind other reaches every judge whose inputs it holds.

Q9. The hook into the BMad architect's workflow. Ruling (D435): the design guide and the review take a plain input and return a plain result that any process can call at its own step; the hook into the architect workflow of BMad is designed and tried before the release, and a hook that changes BMad goes through its customization only.

Q10. A field for stated constraints on the Abstraction item, such as "an order quantity is between 1 and 99" stated in a field comment. Ruling (D433): each Abstraction item carries a field for the limits its source states, because the prevention judge found nothing until the limits reached the model.
