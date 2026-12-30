---
title: "PRD: review any abstraction by the simplicity rules of the book"
template: prd
status: draft
created: 2026-12-10
updated: 2026-12-26
author: bmad-agent-pm
sources: [_bmad-output/.archive/initiative-review-any-abstraction/analysis-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/analysis-smaller-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/tickets/, docs/records/decisions.md]
---

# PRD: review any abstraction by the simplicity rules of the book

## Table of Contents

- [Problem and users](#problem-and-users) — who has the problem, the 3 users, why now
- [OKRs](#okrs) — the success measures with 3 bands each
- [Scope and non-goals](#scope-and-non-goals) — in now, later, never
- [Invariants](#invariants) — the rules every epic keeps
- [Functional requirements](#functional-requirements) — FR1 to FR31, each with its source, and the retired ids
- [Non-functional requirements](#non-functional-requirements) — cost, time, stability, Haiku, hook, generic
- [Shared nouns and seams](#shared-nouns-and-seams) — the words several epics share, and the outside owners
- [Journeys](#journeys) — the architect, the maintainer, the decider of the consumer
- [Capabilities Matrix](#capabilities-matrix) — capabilities to epics and OKRs
- [Epic map and release slices](#epic-map-and-release-slices) — the write phase, the test phase, the release, the later epics, the order of the work
- [Deferred decisions and risks](#deferred-decisions-and-risks) — the OPEN items for Winston and the maintainer
- [Calls made with no person present](#calls-made-with-no-person-present)
- [Assumptions](#assumptions)

## Problem and users

Update of 2026-12-26 (D524 q to s). Phase 1, the epic settled-engine, is built: the 8 checks below, the extraction, the REST contracts, the input from code, the report and the guide stand with clean script tests. No question has run on a model in this form, so no key result has a number for it. The questions of Prediction Failure, of Incomplete Mental Model and of the extraction keep their measured words, and phase 2 splits them (D524 r).

Update of 2026-12-25 (D521 to D524). An id such as PF1 names exactly 1 question, 1 script stands for each failure, and a check is 1 thing that this script finds, named by the marker of the failure and the name of the check, as `PF/misleadingName` (D524 a, b, n). The first release is an alpha for tests, first of all on the design documents of an architect, and it also takes code as an input for tests (D524 h). It holds these 8 checks, and the values of a closed set that the script of a part with no name judges (D524 o):

| Check | What it finds | Failure or quality of the book | Its id in the code before D524 |
|---|---|---|---|
| `PF/misleadingName` | a misleading name | Prediction Failure | PF1 |
| `PF/misplacedInnerPart` | an inner abstraction under a name where no reader looks for it | Prediction Failure | PF2 (D521 g) |
| `UP/detailsAmongParts` | a part with no name, also a value of another part among the values of a closed set | Unnamed Part Failure | UP1 |
| `IM/decisionInSeveralPlaces` | a decision in several places | Incomplete Mental Model | IM1 |
| `IM/changeInSeveralPlaces` | data that several abstractions change | Incomplete Mental Model | IM2 |
| `FF/failureToldAsSuccess` | a failure that is told as success | Fail Fast | none, new |
| `LD/ruleInTheWrongPart` | a business rule that a screen or a part that only passes data on decides | Leaked Details | none, new |
| `LI/oneRequestForEachItem` | 1 request for each item where 1 request takes all | Looped I/O | none, new |

The form of a check name and `PF/misleadingName` are ruled (D524 n). The other 7 names are the proposal of the architect. Where an older ruling, ticket or line of this PRD uses PF1, PF2, UP1, IM1 or IM2, it means the check of the fourth column. The flows of the checks stand in [architecture-flows-of-the-engine.md](architecture-flows-of-the-engine.md). The work runs in 2 phases: the epic settled-engine writes the settled engine, and the epic test-evaluate-fix measures it. Where the update of 2026-12-24 differs from this one, this one holds.

Update of 2026-12-24 (D518, D519, D520). The engine is a step engine: a check is a declaration of small steps with 1 function that decides pass, a finding or a question to the writer (D522), each question stands only in the agent file of an agent of its own on Haiku at low effort, and a run goes stage by stage through files. Where this PRD says judge of a check, such as the PF1 judge, it means the check with its steps since this update. Where an older sentence of this PRD speaks of a judge file, `sends`, `requires` or a `why` written by a judge, the requirements of this update hold.

This PRD is for Winston (the BMad architect, who writes the architecture next), Sofia (the BMad Product Owner, who reworks the epics and stories from it) and the maintainer. It builds on the analyses [analysis-review-any-abstraction.md](analysis-review-any-abstraction.md) and [analysis-smaller-engine.md](analysis-smaller-engine.md) and the rulings D335, D426, D427, D432, D465, D467, D474, D492, D493, D495, D498, D501, D503, D508 to D511 and D512 to D524 in `docs/records/decisions.md`. Every ruling is named by its D-number only. The update of 2026-12-18 rewrites this PRD for the smaller engine of D498, D501, D503 and D508 to D511; where an older ruling and one of D498, D501, D503 and D508 to D511 differ, the newer one holds.

The problem. The review of the plugin laminar judges code only. A writer of a design, such as the architect agent of BMad, meets the simplicity rules of the book only after the code exists, so the rework comes late. The book says the rules are not bound to code: "This principle applies to any named whole and not only to code, because parts and details exist wherever something has an inside." (*The Single Level of Abstraction Principle*, *What Single Level of Abstraction Means*). D426 rules that every name is an abstraction with a visible part of the abstraction and internals of the abstraction, at every scale, from a method to a class, module, service, system, room or building, and that some rules need the enclosing abstraction and the other inner abstractions of the enclosing abstraction. 2 trials of the shape mode of the code review on an architecture document of the project show that the judges find real failures in a design document once its content enters the model (5 kept findings in trial 1, 44 in trial 2), and that the extraction, not the judging, decides the result: what the extractor drops is never judged, and what it invents is judged as if the document said it (about 7 of 44 kept findings). The current judges also carry prior issues: large bodies that vary between runs (D335), a direction line that readers take as the fix (D431), invented names (D292), and code-only inputs (D191).

What this is. 2 skills of the plugin laminar (D432), which both ship in the first release (D501): a guide that a writer reads before the work, and a review that judges the finished work by a part of the same guidance. The goal of the release is a design that passes in 1 round: the architect writes a document with the guide and the review finds nothing, and in the worst case 1 fix with the guide makes a second review find nothing (D501). The review runs on a small engine. Scripts read each fixed form of a document and small questions read its plain text (D523), and a script decides every fact it can check; each abstraction has a type, and in the first release every document abstraction has the type `generic-abstraction` (D503). Each check asks 1 small question per step about exactly 1 abstraction, on Haiku at low effort (D498), and a script decides pass, a finding or a question to the writer from the answers (D519, D522). The script asks a check only of an abstraction that holds what its `needs` names. No refuter, verifier or vote stands after the judges: the result of the review is the raw results of the judges, and noise is kept low by the design of each judge (D501, D503). The first release checks Prediction Failure, Unnamed Part Failure and Incomplete Mental Model (D503), and Fail Fast, Leaked Details and Looped I/O (D524 o), by the 8 checks of the table above. Whether the code review later moves onto this engine is decided later, and the precision of the raw results is the evidence for it (D501).

Why now. A consumer of the plugin waits for design rules and a review of architecture documents before its own work goes on.

The users:

- The architect agent of BMad, and any writing process that produces a design: it reads the guide before it writes and calls the review on its finished document through a plain interface (D432). It reads each fail result, with its failure, place and why, and fixes the document or records a reason. Its job is a design that passes the review in 1 round (D501). Because no refuter or verifier stands between a judge and the writer, a false fail costs the architect a rework of a sound design, so the precision of the raw results is what makes the release useful to it.
- The maintainer: builds, grades and releases the judges, pays for the runs, and decides what the decider of a track may not. The maintainer reads every result, pass and fail, to grade the judges and to count the flips across runs.
- The decider of the consumer: reads the fail results as findings, and may read the check of a judge as evidence for a fix or a recorded reason, never as an authority over its own project rules or its rubric.

Non-users: a reader who wants a check of stack, deployment, observability, cost, security standards, data migrations or contract versioning. Those checks stay with the rubric of the writing process (D426).

## OKRs

Each key result is read on the eval documents of E04 by the skill `run-eval` in the test phase, the epic E09 (D495), because no production use exists before the release. Every key result is read on the raw results of the judges, with no verify stage, because the engine has none (D501); a fail result is a finding, and a fail that a script check drops, such as a quote that does not stand in its lines, counts as no finding and is counted on its own line. The bands of OKR-1 to OKR-5 and OKR-11 are ruled by D510 (OQ-13); the bands of OKR-8 follow D501; the bands of OKR-6 are set from the first graded run of the test phase, as D510 rules; the bands of OKR-7, OKR-13 and OKR-14 are ruled by D509, and OKR-10 at its Passable band blocks the first release by D510 (OQ-20). Each paid run compares its own cost plan with its measured cost and time, and the trial numbers stand only as a bound (D510).

The release number for quality is not decided (OQ-23). The key results below, such as the 0 flips of OKR-8, stay written as they are until it is ruled, and none is lowered. No measured form reaches 0 flips yet. An earlier form of 4 checks ran 3 times on 18 eval documents: it found 42, 47 and 48 of 61 planted failures outside the held-out part, reported 5, 4 and 0 of the simple forms, and changed more than half of its results between the runs. Earlier forms on 5 real design documents gave mostly results that a reader called useless. So the eval documents alone do not show that a finding is worth the time of the architect, and no key result measures that yet (OQ-32).

The bands keep their numbers and are read over every check of the release, the checks of D524 (o) included. No band is set or lowered for 1 check. 3 of the 21 eval documents hold lines on Fail Fast, Leaked Details and Looped I/O, with 2 or 3 planted failures for each outside the held-out part, so 1 line moves the share of such a check by a third or more. In every other document a right finding of these checks counts as unlisted. No line plants an inner abstraction under the wrong name, so `PF/misplacedInnerPart` has no measure on documents yet.

The numbers below on the added checks are guesses of the architect, not measures, and no goal. No question of these checks was ever asked of a model.

| Added check | Guess on code | Guess on documents |
|---|---|---|
| `FF/failureToldAsSuccess` | 2 to 4 of 4 failing cases found, 1 to 3 of 11 clean ones reported | 60 to 85 of 100 failures found |
| `LD/ruleInTheWrongPart` | no guess apart from the one for documents | 45 to 75 of 100 found, 5 to 20 of 100 decisions of a screen wrongly reported |
| `LI/oneRequestForEachItem` | 5 to 7 of 7 cases found, 0 or 1 of 5 cases with clean lines reported | 65 to 90 of 100 found, 5 to 15 of 100 callers of a clean document sent to the writer as a question |
| Values of a closed set | no guess apart from the one for documents | 30 to 60 of 100 found |

**Objective 1: the review finds the failures of the book in a design document, and nothing else.**

| OKR | Measure | Today | Passable | Good | Excellent | How and when it is read | Epics |
|---|---|---|---|---|---|---|---|
| **OKR-1 — Planted failures found** | Share of the planted failures of the eval documents that the checks report as a finding; a check that is not judged counts as a missed failure | no generic review | 70% | 85% | 95% | in each of the 3 runs of OKR-8, in the test phase and before the release | E01, E03, E04 |
| **OKR-2 — Simple forms pass** | Fail results on the forms of the eval documents that the book calls simple | no generic review | 0 in every run | 0 in every run | 0 in every run | the same runs; this is the main gate of precision, because no verifier filters | E01, E03, E04 |
| **OKR-3 — Invented names** | Findings that name a part, owner or body the source document does not state; the name of a missing part in a finding of Unnamed Part Failure is the 1 exception | about 7 of 44 in trial 2 | 0 in every run | 0 in every run | 0 in every run | the same runs, each finding checked against its source lines | E01, E02 |
| **OKR-4 — Coverage report** | Share of the stated parts of an eval document that the coverage report lists with a status: entered, read and nothing found, not read, dropped by the quoted-name check or left out by the script (D523) | trial 1 dropped endpoints, tables, flows and rules with no report | 100% | 100% | 100% | coverage report of each eval run, at no model cost | E02 |
| **OKR-13 — Extraction coverage** | On each eval document, the share of its expected abstractions that the extraction gives by name and place, and the count of extracted abstractions that match no expected one | not measured; extraction is graded today only through the findings | 90% found, 0 unmatched | 95% found, 0 unmatched | 100% found, 0 unmatched | the extraction eval of each eval document, before any judge call, at no judge cost | E02, E04 |
| **OKR-5 — Outside software** | Planted failures found on the 1 plan outside software | none | at least half found, 0 fails on its simple forms | all found, 0 fails on its simple forms | all found in 3 of 3 runs, 0 fails on its simple forms | the same runs; no release gate: where it misses Passable, the release claims no reach beyond software and a backlog ticket records the result (D510) | E04 |

**Objective 2: each judge gives the same answer on every run, at a cost and a time that fit the step of the architect.**

| OKR | Measure | Today | Passable | Good | Excellent | How and when it is read | Epics |
|---|---|---|---|---|---|---|---|
| **OKR-8 — 0 flips** | Pairs of abstraction and check whose result differs across 3 runs of the whole eval suite, per check, a pair judged in 1 run and not in another counting as a flip; flips of each step on its closed fields are listed beside it | not measured | 0 | 0 | 0 | 3 runs of the whole eval suite in the test phase, 1 run folder per run; a check with 1 or more flips is not stable (D501) and leaves the release by its gate (FR12) | E03, E04 |
| **OKR-6 — Cost per planted failure found** | Measured cost of 1 review run on an eval document, divided by the planted failures it finds; a fail that is no planted failure is not counted | not measured | at most the baseline (D510) | at least 25% below the baseline | at least 50% below the baseline | measured cost from the transcripts of each graded run; the baseline is the first graded run of the test phase on the same eval documents and judges | E01, E03 |
| **OKR-7 — Cost per run** | Measured cost of 1 review of 1 architecture eval document of about the size of the trial document | $6.44 by plan estimate on the old engine (trial 2), a bound only | at most $6.44 (D510) | at least 25% below the first measured run | at least 50% below the first measured run | the full measured cost of each graded run | E01, E02, E03 |
| **OKR-14 — Time of a run** | Wall time of 1 review of the same eval document, from the start of the extraction to the written report, over all its stages | not measured | measured and recorded in every graded run, and short enough that the architect runs the review at its step in the trial of OKR-11 | at most 10 minutes | at most 5 minutes | the start and end times of each graded run; where Passable fails, a grouping of calls is weighed again (D498) | E01, E03, E06 |

**Objective 3: the architect gets a design through the review in 1 round.**

| OKR | Measure | Today | Passable | Good | Excellent | How and when it is read | Epics |
|---|---|---|---|---|---|---|---|
| **OKR-10 — 1 round with the guide** | Fail results of the review on a fictional brief that the architect writes with the guide, in the first review and after 1 fix with the guide | no guide, no generic review | 0 fails in the second review after at most 1 fix with the guide, on 1 brief (the release gate) | 0 fails in the first review, on 1 brief | 0 fails in the first review, on 1 brief per architecture template of the architect | end-to-end run of the architect through the hook in the test phase, with OKR-1 and OKR-2 met by the same judges (D501); Passable blocks the first release, and where it fails because of the architect agent and not because of the judges or the guide, the test phase may relax it on that evidence (D510) | E06, E07 |
| **OKR-11 — Hook works** | The BMad architect calls the guide and the review at its own steps through BMad customization only, on 1 fictional brief | no hook | tried once end to end | tried on 2 templates of the architect | tried on every architecture template of the architect | spike run of E06 before the release, through entries scoped to the fictional trial brief and removed after the trial (D432) | E06 |

Retired key results:

- OKR-9 — Haiku-ready is retired, because every agent of this engine starts on Haiku at low effort (D498). Its useful half, held-out items per judge, stays in FR26.
- OKR-12 — Migration test is retired, because the first release has only the type `generic-abstraction` (D503), the types of code come with the checks of code, and the move of the code review onto this engine is decided later (D501).

Counter-metrics:

- OKR-2 and OKR-3 keep OKR-1 honest: a review that finds more planted failures by failing simple forms or invented names does not pass.
- OKR-1 keeps OKR-8 and OKR-10 honest: a judge that always answers pass has 0 flips and lets every document through, so 0 flips and 0 fails count only beside OKR-1 at Passable or better.
- The count of fails that a script check dropped, by reason, stands beside OKR-2 and OKR-3, so a noisy judge cannot hide behind the script checks.
- OKR-7 and OKR-14 keep OKR-13 honest: more abstractions raise the calls, because each call judges 1 abstraction (D498).
- OKR-6 is read only against a baseline of the same eval documents and the same judges, so a run that drops a judge or a document is no gain in cost (D510).
- The per-judge gate keeps the release honest: a judge that fails simple forms or invented names, or flips, leaves the release, even where it raises OKR-1 (D510, FR12).

## Scope and non-goals

In now (the first release):

- The review skill `abstraction-review`, as an alpha for tests, first of all on the design documents of an architect (D524 h): for a document and free text, and for code as an input for tests, such as a branch, a pull request, a commit or files, where the user names this review (FR30), with the 8 checks of FR12, whose generic questions run on every abstraction that holds enough for them, on Haiku at low effort (D498, D503, D521, D524).
- The abstraction in 1 form with its type, the document extraction, the REST contracts of a document (FR29), the fields that the added checks read (FR28), the coverage report and the extraction eval (FR1, FR8, OKR-13).
- 1 script for each failure, which holds its checks: the steps, what each step sees, the form of each answer and the function that decides, with 1 id and 1 agent file per question (D519, D524).
- The results file of the raw results of the judges and a report of the fail results (D501).
- The guide skill `abstraction-guide`, built from the same checks (D501).
- The eval documents with planted failures, simple forms, expected abstractions and 1 plan outside software, and the 3 runs that count the flips (OKR-8).
- The plain interface for any process, and the BMad hook designed and tried before the release (D432).

Later, each with what brings it in:

- The types of 1 scale as a filter of a question, the roles and the groups, with the checks of code (D503, D524 c).
- A refuter, a verifier or a grouping of calls: only where the test phase decides it on measured results (D498, D501).
- A question on a larger model, such as Sonnet: not in the first release, whose questions run on Haiku only (D521 u, D524 c, OQ-26).
- The system-scale rules of correctness and performance that stay after D524 (o), backlog story 111: a later epic of this initiative (D426), E08. These checks run on abstractions of software at any scale, such as the services of an architecture document (D426).
- The full code eval suite on the new engine, and the comparison of both engines on all code cases: release 2 (D524 t, backlog 209).
- The codebase as an input (backlog 50, D184): a reader into the same form. The code input of D524 (h) does not wait for it, because it comes through the scripts of the code review.
- A check of 2 places that state another shape of the same REST contract (flows, section 16).

Out of this initiative, each with its reason:

- The replacement of the present judges of the code review: the new engine is built so that the code review can move onto it with nothing lost, and the move is no part of this initiative (D501, D524 l, INV-10).
- A failure that needs a search by an agent, such as a loop whose reason stands in another file: no question raises the suspicion that starts such a search, no eval measures it, and its cost has no limit yet. The code review keeps its judges for these failures.
- The other checks of correctness, design and performance than Fail Fast, Leaked Details and Looped I/O, but for the system-scale rules of E08 (D426, D524 d, o).

Never in this initiative:

- A design fix, a direction line or a suggestion on how to fix a finding (D427, D431, D524 j): a step that proposes a rename or a split belongs to another skill.
- A check of Working Memory Overload (WM1) or of Compression Failure (CF1) in the review of any abstraction (D503); the code review keeps its own rules on both.
- An answer of a judge other than pass or fail, such as cannot-judge (D511), and a vote of repeated calls (D501); every question is asked 1 time (NFR3); the question to the writer of D522 is a result of the script and no such answer.
- A check that no failure of the book covers: data migrations, contract versioning, stack, deployment, observability, cost and security standards, which stay with the rubric of the writing process (D426).
- A check of correctness or performance on an abstraction beyond software, such as a room or a folder tree: the book states correctness and performance at every scale of software, with no sentence that limits them to code, and is silent beyond software, where it carries only the 2 principles and prediction (D426). The simplicity checks run on any abstraction; the correctness and performance checks run on abstractions of software at any scale. Whether `FF/failureToldAsSuccess` and `LI/oneRequestForEachItem` need a gate that keeps them on software is open (OQ-31).
- Open construct overload for documents.
- A rule the book does not state: a hard count of sections or components, a depth ruling with no forecast of change, 1 naming dimension forced across enclosing abstractions (D426).
- A change of the existing code review, its judges, its refuter or its verifier (D474, D501).
- A change of BMad outside its customization (D432).

What stays and what changes:

| Part | Stays | Changes | Added |
|---|---|---|---|
| Code review skill, its judges, refuter, verifier, shape mode | as it is (D474, D501) | nothing in this initiative | — |
| Shape-mode script defects D1 to D8 | in the code review | not fixed here; 1 backlog story (analysis section 3) | their design lessons become requirements here |
| Design skill | as it is | nothing | — |
| Generic review | — | — | new skill, new checks on Haiku, no refuter and no verifier (D501) |
| Guide skill | — | — | new skill `abstraction-guide` (D432), in the first release (D501) |
| BMad | as installed | only through `_bmad/custom/` (D432) | the hook |

What leaves the first release: WM1 and CF1 leave by ruling (D503). Each check of FR12 stays only where it passes its own gate, and only a failure of the check on a misleading name, PF1 in D510, blocks the release; the trigger eval stays in the release, and the topic slices of the guide stay out.

## Invariants

- **INV-1 — No client words:** Every file of this initiative shall name a project only as "the project" or by its project alias, because the repository is public.
- **INV-2 — No project code:** Every file of this initiative shall hold no code of a project.
- **INV-3 — No invented owner:** IF the source states no owner for a rule, THEN the extraction shall keep the rule as its own abstraction under each place that states it (D427). Places that give the same answer pass, also where the text names no owner (D522). The review gives a finding only where the places give different answers, or where the text itself says that 2 or more abstractions each make the decision on their own (D427, D522).
- **INV-4 — No invented names:** IF the source states no name or body for a part, THEN the extraction shall add no name and no body (D427, D292).
- **INV-5 — Failure only:** Each finding of the generic review shall name 1 cognitive failure of the book and its place (D427). The wording is open, because 2 checks of the release belong to no cognitive failure (OQ-29).
- **INV-6 — No fix in a finding:** No result of the generic review shall have a field for a fix, and IF the `why` of a finding, which the script of a check writes with words that a judge returned, proposes a direction or a design fix, THEN the eval shall count it as a defect of that check (D427, D431, D501, D519).
- **INV-7 — Book only:** Each check shall rest on a sentence of the book or on a recorded ruling of the book's author (`.claude/rules/authority.md`, sections 1, 2 and 7).
- **INV-8 — Framed by failure:** Each check shall be framed by the cognitive failure it detects (`.claude/rules/authority.md`, section 4).
- **INV-9 — Absence is no defect:** IF an abstraction holds less than the `needs` of a check, or is stated only in part and the check is `wholeOnly`, THEN the script shall not ask that check of it (D511, D519).
- **INV-10 — Code review unchanged:** IF a change edits the existing code review or its judges, refuter or verifier, THEN the later decision on the move of the code review shall own that change (D474, D501).
- **INV-11 — BMad by customization:** IF the hook needs a change of BMad, THEN the change shall stand in `_bmad/custom/` only (D432).
- **INV-12 — Paid runs within limits:** Every paid run of this initiative shall follow the spending limits of `.claude/rules/session-work.md`, section 3.

## Functional requirements

The BMad template of an initiative PRD keeps requirement ids for the epic PRDs; this PRD writes them here because the maintainer asked for them (see Calls made). Each line names its source: a ruling, the analysis (A, with its section), the analysis of the smaller engine (S, with its section), the brief (B, with its section), or the book report (BR, with its section). A line marked PROPOSED rests on an agreed direction that no ruling holds yet; Winston designs it, and the maintainer can still change it. A retired id stays retired and is not given to a new requirement.

| Id | Requirement | Source |
|---|---|---|
| FR1 | The review shall read each input as abstractions in 1 form, whatever the input. The input may be everything that the present code review takes, which is a branch, a pull request, a commit or files, and also a document or free text. Each abstraction shall have 1 type from a closed list that grows by a new value; the word for it is type in every file, script and record of the engine, never kind or scale. | D503, D511, D524; B3 |
| FR2 | Each abstraction shall give the data that the questions of the book need: name, visible part of the abstraction, internals of the abstraction, enclosing abstraction, users and source place (section and lines). An abstraction stores no field for the other inner abstractions of its enclosing abstraction: they come from its enclosing abstraction (D493). The exact field set is ruled by the architecture (D493). A step names the fields it sees from a closed list. | BR3, D426, D493, D511, D519 |
| FR3 | Each abstraction shall carry a field for the limits its source states, such as a maximum count or an allowed range. | D427 |
| FR4 | In the first release every document abstraction shall have the type `generic-abstraction`, which stands for every type; the value any is not used. Every question of the first release shall be generic: it names no scale and runs on every abstraction that holds enough for it, whether it comes from code, a document or a list. A later question of 1 scale, such as whether a folder is divided by the business or by the technical layers, shall name its scale in its step in the script and run beside the generic ones, never in place of them. Roles and groups of abstractions come with the checks of code. | D503, D524 c |
| FR5 | The extraction of a markdown document, by scripts and small questions (D523), shall produce 2 trees: the design the document describes, and the structure of the document itself (title, chapters, sections, subsections). | D426 |
| FR6 | The extraction shall invent no owner, name or body; a rule with no owner shall stay its own abstraction under each section that states it. A script shall decide every fact it can check, such as the structure, the type and the places, and shall keep a span that an LLM returns only where its quote stands in its line. | D427, D292; S2 PROPOSED |
| FR7 | Each abstraction that changes an existing abstraction shall show which abstractions are unchanged, or mark the abstraction partial where the current internals of the abstraction are not known. | A1.4 (lessons of D2 and D6) |
| FR8 | The review shall write a coverage report before any judge runs: each stated part with its status, and each place that was not read with the reason (D523). | A1.3, A5.1, epic extraction-and-coverage |
| FR9 | The review shall report a heading of a fixed template like any name, and a project shall leave those findings out through its project conventions, which a script applies before any judge call. | D430, D465 |
| FR10 | Each step of a check shall ask 1 small question about exactly 1 abstraction, the whole or each of its inner abstractions, on Haiku at low effort by the agent of that question, and its answer shall have a declared form that a script checks. The questions of Prediction Failure, of Incomplete Mental Model and of the extraction keep their measured words although some hold steps or exceptions, until phase 2 splits them and the evals show no loss (D524 r). An answer that leaves out a place is invalid, and a missing answer of either side makes the pair not judged (D524 s). A step reports nothing; 1 function of the check decides pass, a finding or a question to the writer, and a question is no finding and never blocks (D522). A step may read earlier answers, with at most 3 stages, no loop and no step that creates steps. | D498, D511, D519, D522, D524 r, s |
| FR11 | 1 script shall stand for each failure, and no engine module and no workflow shall name a failure. The script holds the checks of the failure, each with its questions, their scale, needs, order and conditions, what each step sees, the form of each answer and the function `decide`; an agent file holds the question and none of these. The checks of 1 script shall decide apart, so a missing answer of 1 never removes a finding of another. The scripts and the question files shall stand in folders of the group, such as simplicity, and of the failure. 1 shared workflow shall ask the questions of all failures. The engine has 6 slots for further model calls: decide and search in the script of a failure, and prepare, refute, verify and an own section of the report in the script of the run. All of them stay empty, as keys with the value null, and 1 is filled only when a measure shows its gain. Every question is asked 1 time, and the key to ask a question several times comes with the first question that needs it (D524 k). Another way to ask shall be another checks folder, with no change of the engine. The script shall ask a check only of an abstraction that holds what its `needs` names, and a message shall hold exactly the fields that the step sees. | D501, D511, D519, D524 b to g, k |
| FR12 | The first release shall hold these checks, each on every abstraction that holds what its first question needs. (1) `PF/misleadingName`: it shall ask what the name alone predicts before any step sees the internals. (2) `PF/misplacedInnerPart`: it shall ask which inner abstractions the name does not describe, and ask where a reader looks only for those; a finding needs both answers against the place, and it asks only about what stands under the outermost names of a source. (3) `UP/detailsAmongParts`: it shall first ask which inner abstractions are together for 1 thing (UP1) and stop with a finding where the rules of the script leave a group; else it shall ask at the same time whether each is a direct part or a detail, where each belongs, which schema the list matches and which names only list steps (UP2 to UP5); groups that share only 1 entry stay 2 parts, 1 lone detail is a failure, and a mix of business and technical is no finding by itself. (4) `IM/decisionInSeveralPlaces`: a finding where places of the text give different answers to 1 business question, or where the text says that 2 or more abstractions each make the decision on their own; places that give the same answer pass, also where the text names nobody who makes it. (5) `IM/changeInSeveralPlaces`: a finding where the text says that 2 or more abstractions change the same data on their own, or that another abstraction than the 1 stated owner changes it itself, and a question to the writer where the text does not say how the data is changed. (6) `FF/failureToldAsSuccess`: a finding where an abstraction tells a failure as success. (7) `LD/ruleInTheWrongPart`: a finding where a screen, or a part that only passes data on, decides a business rule. (8) `LI/oneRequestForEachItem`: a finding where an abstraction makes 1 request for each item and 1 request takes all; it passes where the source says that the called system takes only 1 item (D524 o). The script of (3) shall also judge the values of a closed set as a list and report a value that belongs to another part. The chains of (6) to (8) are a proposal of the architect until phase 2 measures them. A check stays in the first release only where it gives no finding on a simple form and none on an invented name (OKR-2, OKR-3) and has 0 flips across 3 runs of the whole eval suite (OKR-8); a check that fails its gate leaves the release as a backlog ticket with its measured result, and only a failure of `PF/misleadingName` blocks the release (D510). | D501, D503, D510, D519, D520, D521, D522, D524 n, o |
| FR13 | Each judge shall ask the book's question of its failure in the order the question needs, such as the prediction from the name before the reading of the internals of the abstraction. | B3, A2 (D58), D498 |
| FR14 | Retired: the Compression Failure judge leaves the review of any abstraction. | D503 |
| FR15 | The inner abstractions of 1 enclosing abstraction shall be judged for Unnamed Part Failure on 1 abstraction level inside that enclosing abstraction, and no rule shall compare the naming dimension of 2 enclosing abstractions. The inner abstractions of a class shall be judged in 2 lists and never in 1: the class name with its public methods, and the class name with its public fields, by the same questions in the same words, and each list goes through the flow of FR12 (3) alone. A private field stands in no list, and a public method that only returns a value stands in the list of the methods. A closed set is 1 abstraction and each of its values an inner abstraction, from code as from a schema or a class diagram. The messages shall put the same words around a list for every source and hold no instruction. | D426, D521, D524 n, o |
| FR16 | The review shall report a gap of a document only where a failure of the book applies, such as 2 writers that each change 1 table on their own, which is an Incomplete Mental Model, because no 1 abstraction owns the change (D493, D522), or a misleading name in a state model. | D426, D493, D522 |
| FR17 | The result of the review shall be, for each pair of abstraction and check, pass, fail, to consider where the text does not settle the answer, not judged where a step has no answer, or not asked where `when` of a step left its call out. A fail is a finding: it names its failure, its check, its abstraction with its path, 1 sentence and the source lines, which the script copies by line number. No finding blocks anything and none carries a severity. 1 problem shall give 1 finding, and 2 findings join only where they are about the same thing, so 2 rules on 1 line give 2 findings (D524 s): where 2 checks see the same at the same cited place, the report shows the entries of the table of section 15 of the flows, and an entry that names 2 failures counts for both in a grade. A result to consider is a question to the writer: it is no finding and never blocks. The report prints the findings, prints the questions apart from them and lists what was not judged. | D427, D431, D501, D511, D519, D522, D524 |
| FR18 | Retired: the engine has no refuter and no verifier, and the test phase may decide this again on measured results. | D501 |
| FR19 | An id shall be the 2-letter marker of what the question is for and a number, and shall name exactly 1 question, which is 1 prompt with 1 agent file, whose name starts with the id. The markers are EA for the questions that read a text into abstractions (extract abstractions), PF, UP, IM, FF, LD and LI. An id may go to a new question, also after a release; the old prompt is dropped, or kept apart under another name where it is still needed. A check has no id: it is named by the marker of the failure and its name, as `PF/misleadingName`, in a narrowing line, a finding, the choice of checks and the label of a call, and its guide sentence stands with it. An eval line names the failure and never the question. Each question shall stand only in its agent file, and its first line is the question. A step may set its model and effort; where left out, they are Haiku and low, and no step of the first release sets a larger model. | D498, D511, D519, D524 a, n |
| FR20 | A project shall narrow the scope of a laminar rule, such as leaving out the headings of a fixed template, and shall turn off a code convention; it shall never turn off a laminar rule and never add to one. | D465, D430 |
| FR21 | The review shall let a tool match a result across runs by its check and its abstraction, and never by the id of a question, which may go to another question, so the id of an abstraction shall stay stable across runs of 1 document; a joined finding also lists the ids of its other places, and a decided finding matches the id or a joined id. | D273, D493, D501, D519, D524 |
| FR22 | The guide and the review shall take their input and return their result through a plain interface that any process can call at its own step, by the 5 commands `outline`, `abstractions`, `plan`, `next` and `results`, and the caller passes only paths between the stages. The review shall take an optional file of decided findings that the writer keeps in its own project, matched by script after the checks on the failure and the abstraction id (D465). | D432, D465, D519 |
| FR23 | The hook into the architect workflow of BMad shall be designed and tried before the release. | D432 |
| FR24 | The guide skill shall ship in the first release as 13 files: `SKILL.md`, and in `references/` the file `checks-of-the-review.md`, 7 files on any abstraction in `any-abstraction/` and 4 files on software alone in `software/`, with no upper limit on the whole (D525). A design with no software opens no file under `references/software/`. The checks file holds for each check of FR12 its id, its question, its guide sentence, and the place of the reason and the fix, and no line of a question agent, because the wording of a question changes with each measure and a writer needs the rule (D524 q). The book has no question for FF, LD and LI, so their question and guide sentence are the review's own and marked as such. The writer loads only the file of the step at hand and asks its failure questions of its own work. The guide gives the 2 principles, covers simplicity and flexibility, asks a few questions of correctness and performance for any abstraction, marked as an extension, holds no rule narrower than the book, which stays in the skill `code-style`, and gives no naming rule for API or schema types beyond the sentences of the book. It may ask a question of the book that the review does not ask, and the label `(not asked by the review)` stands after each such question. | D426, D432, D501, D509, D519, D520, D524, D525 |
| FR25 | The eval documents shall be fictional and written in the templates of the architect of BMad, at least 1 per template, so a run also shows that every part form of those templates enters the model. They shall hold planted failures in each part form and 1 planted table-name failure, forms the book calls simple, the list of their expected abstractions by name and place, a held-out part that no tuning reads, and 1 plan outside software. They shall hold no text of a real architecture document. Beside them shall stand generic lists, half failing and half clean, which phase 2 writes because each needs the verdict of the maintainer, the code cases of the code review suite for the failures that both engines check, and the cases of the added checks that section 15 of the flows names, each new case written fresh in an invented shop or home. | D467, D521 j, D524 i, o, E09-REQ-80, E15-REQ-21, E15-REQ-28 |
| FR26 | Each check shall have held-out eval items from its start, read on Haiku against their expected lines; a grade prints the held-out lines as counts only, unless a person asks for them. A line shall name the failure and never the question. A line on a part with no name names its details and counts only where they are right, and 1 decision in 2 places is 1 line with the ids of both abstractions. A failure that the new engine does not check is named as not checked and never counts as passed, and a forbidden line that no answer judged counts as not graded and never as passed (D524 s). A measure shall keep a copy of the prompts that it ran, so a stored result stays readable. | D335, D498, D518, D519, D524, E15-REQ-20 |
| FR27 | The rules shall stand in 3 layers: the laminar rules, which judge abstractions at any scale; the code conventions, which judge forms of code; and the rules of a project. The generic review shall hold only laminar rules. | D465 |
| FR28 | The extraction shall deliver what the added checks read: the texts inside an abstraction, its users, its calls, its decisions and their decider, each line with its own abstraction and place. A step may ask only about the numbers that an earlier step chose. Where a diagram holds `loop`, `par`, `alt` or `opt`, the message carries the texts around each call, and an answer arrow becomes a text and no relation. | D524 o, E15-REQ-24, E15-REQ-25; the field names PROPOSED |
| FR29 | A script shall read the REST contracts of a document: a method with its path, a JSON body and an OpenAPI description become an endpoint with its parameters, its request, its response of each status and their fields, so the same questions judge them. What the script cannot read is listed as not read, and no link is opened. | D524 p |
| FR30 | The review shall take code as an input for tests, such as a branch, a pull request, a commit or files, through the scripts of the present code review with no change of them. A request to review code starts the present code review, and this review starts on code only where the user names it. It runs from the input to the report by the steps of its skill file alone. | D524 h, INV-10, E09-REQ-86 |
| FR31 | No question shall filter a result before the report: a finding is reported also where the code may break the rule on purpose, or where another source settles a name. The report gives no suggestion on how to fix a finding. Who uses the report decides what to do with it. | D524 j, m |

## Non-functional requirements

| Id | Requirement | Source |
|---|---|---|
| NFR1 | **Cost.** Every graded run shall record its measured cost per call, per run and per planted failure found, against its own cost plan; the trial numbers of the old engine (about $0.025 and about 15k tokens per judge call; $6.44 and 258 calls for trial 2) stand as a bound only. Each paid run follows the spending limits of the person who runs the session (INV-12), and the Haiku prices are confirmed by a measured run before any estimate is trusted. | A1.1, backlog story 26, OKR-6, OKR-7, D510 |
| NFR2 | **Calls scale with abstractions.** The number of calls shall grow with the pairs of check and abstraction that meet `needs`, times the questions that the chain of the check asks, not with every name. A step that an earlier answer ends is not asked, a step may ask only about the numbers that an earlier one chose, equal questions share 1 call, `plan` prints the calls of every stage before anything starts, and the cost line shall say "filtered" only where a filter was passed. Guess of the architect, not a measure: the added checks and the closed sets need about 62 calls more for a mean document, 39 percent more, about $0.03. | D46, D498, D511, D519, D524 |
| NFR3 | **Stability.** A check is stable only where no result of any pair of abstraction and check flips across 3 runs of the whole eval suite. Noise is kept low by the design of each step: its `needs`, 1 abstraction, a short question and a closed answer, never by a vote of repeated calls or a second call because of what an answer says. Every question of this review is asked 1 time. The engine can ask a question several times and take 1 end result where the script of a failure says so (D524 k), and no script of this review does. | D498, D501, D503, D511, D519, D523, D524 |
| NFR4 | **Haiku only.** Every question of the first release shall run on Haiku at low effort. A step holds the `model` key for a later measure, and no step of the first release moves to a larger model: a check whose measure fails gets a fix of its question and else leaves the release by its gate (FR12). | D498, D521 u, D524 c |
| NFR5 | **Hookable, host neutrality.** The release runs in Claude Code and uses the Workflow tool as a thin layer that only loads the stage file, starts its calls in parallel and returns the answers; scripts do the extraction, the calls, the plan, the checks of the answers, the decision, the render and the cost, and 1 module alone knows how a stage passes. The files a caller passes and reads shall name no construct of 1 host. | D474, D432, D519 |
| NFR6 | **Generic.** Each rule sentence shall hold for any domain and any type of abstraction; no client, company, product or repository name of a project shall stand in any file of the initiative. | `.claude/rules/authority.md` sections 5 and 6, `.claude/rules/projects.md` |
| NFR7 | **No silent lookup.** A lookup that finds nothing, such as the enclosing abstraction or the other places of a decision, shall say so in the coverage report and never read as a clean result. | A1.4 (lesson of D3) |
| NFR8 | **Shipped prose.** Every shipped file shall follow `.claude/rules/prose.md`; a new word gets its row in the vocabulary before a shipped file uses it. | AGENTS.md, prose.md section 4 |
| NFR9 | **Time.** Every graded run shall record its wall time; the calls of a stage run at once and the stages follow each other, and a grouping of calls is weighed again only where that time is too long for the step of the architect (OKR-14). | D498, D519 |
| NFR10 | **No dependency.** The engine shall be Node with no dependency and shall hold no language for conditions: a condition is a JavaScript function of the check file, and a checks folder of a reviewed project is never run. | D508, D519 |

## Shared nouns and seams

| Noun | What it is | Major states | Where its record stands |
|---|---|---|---|
| Abstraction | 1 named whole with its type, visible part of the abstraction, internals of the abstraction, enclosing abstraction, users, source place and stated limits; it stores no other inner abstractions of its enclosing abstraction, which come from its enclosing abstraction (D493) | extracted, left out (in the coverage report), sent to a judge, judged | the run folder of a review |
| Type | The closed class of an abstraction; `generic-abstraction` stands for every type, and the first release has only that type (D503) | — | the list of types, ruled in the architecture |
| Script of a failure | The 1 file of a failure: its checks, each with its steps, what each sees, the answer forms and `decide` (D519, D524) | draft, in force | the folder of the group and of the failure in `analyse-abstractions/` of the review skill |
| Check | 1 thing that a script finds, named as `PF/misleadingName` (D524 n) | in the release, left by its gate | the script of its failure |
| Question | 1 prompt with 1 id and 1 agent file (D524) | in use, dropped | the agent files of the review skill |
| Coverage report | The list of stated parts, each with its status, and each place that was not read with its reason (D523) | — | the run folder |
| Result | The verdict of 1 check on 1 abstraction, decided by script from the answers | pass, fail, to consider, not judged, not asked | the results file of the run folder |
| Finding | A fail: failure, abstraction, check, 1 sentence and source lines | reported, joined, left out by project conventions, decided with a reason | the report |
| Flip | A pair of abstraction and check whose result differs across runs of the same eval suite (D501) | — | the eval record of the test phase |
| Project conventions | The narrowings a project sets on the scope of a laminar rule, and the code conventions it turns off (D465) | — | the project repository |
| Eval document | A fictional document with planted failures, simple forms and its expected abstractions | — | the eval suite |
| Guide skill | The skill `abstraction-guide` that a writer reads before the work (D432) | in the first release (D501) | the plugin |
| Review skill | The skill `abstraction-review` that judges the finished work (D432) | — | the plugin |

The seams:

| Outside system or contract | What crosses | Owner of the other side |
|---|---|---|
| The architect workflow of BMad | the call of the guide before writing and of the review at the end; the findings back | BMad; this repository changes it only in `_bmad/custom/` (D432) |
| Any other writing process | the same plain input and result | that process |
| The rubric of the writing process | every check that no failure of the book covers | the writing process (D426) |
| The code review of the plugin | nothing in this initiative; whether it moves onto this engine is decided later (D501) | the maintainer, with the precision of the raw results as evidence |
| The book | every rule and every quote | the book's author |
| The consumer | a message with the version when a release can design and review architecture documents | the maintainer sends it; Sofia records the promise |

```mermaid
flowchart LR
  W[Writing process, such as the BMad architect] -->|reads before writing| G[Guide skill]
  W -->|finished document, plain input| R[Review skill]
  R -->|fail results: failure, abstraction, place, why| W
  W -->|other checks| RB[Rubric of the writing process]
  B[The book] -->|rules| G
  B -->|rules| R
  R -.->|decided later, D501| C[Code review]
```

## Journeys

- **UJ-1 — The architect writes and passes in 1 round.** The BMad architect starts a design of a change for a shop. It reads the guide (E07), writes the architecture document, calls the review through the plain interface at the end of its workflow (E05, E06), and the review finds nothing. Where it gets a fail result that names the failure, the section and the why, it fixes the document with the guide or records a reason, and a second review finds nothing (D501). A finding on a heading of the template it keeps is left out by the project conventions (E02).
- **UJ-2 — The maintainer grades a judge.** The maintainer writes a judge with its declaration, runs the review 3 times on the whole eval suite (E04, E09), reads the raw results against the expected lines, counts the planted failures found, the fails on simple forms and invented names and the flips, and reads the extraction eval, the measured cost and the time of each run.
- **UJ-3 — The decider of the consumer reads the findings.** The decider reads a finding and the check of its judge as evidence, decides a fix or a reason by its own project rules, and leaves every check outside the failures of the book to its rubric.
- **UJ-4 — The maintainer reviews the findings on a real design document.** Early in the test phase, when the extraction has passed its first paid measure, the review runs on 1 real design document, to look for causes and never to tune on it (D524 t). The session shows the findings 1 by 1, each with its place, what was found and why, and only a few at a time, never as 1 long list. The maintainer chooses which findings to comment on, says of each of those whether it is right, wrong or borderline, and stops when they like, and the session records the answers. This shows whether the findings are right, and it does not show what the review misses.

```mermaid
flowchart TD
  A[Architect starts a design] --> B[Reads the guide, E07]
  B --> C[Writes the document]
  C --> D[Calls the review, E05 and E06]
  D --> E[Extraction and coverage report, E02]
  E --> F[Judges on Haiku, 1 abstraction per call, E01 and E03]
  F --> H{Fail results?}
  H -->|yes| I[Fix with the guide or record a reason]
  I --> D
  H -->|no| J[Design done]
```

## Capabilities Matrix

| ID | Capability | Owning Epics | OKRs Moved |
|---|---|---|---|
| CAP-1 | **Abstraction and check declaration**: 1 form of an abstraction with its type, and 1 script per failure that declares the steps of its checks, with its questions | E01, E02, step engine, settled engine | OKR-3, OKR-13 |
| CAP-2 | **Document extraction with coverage**: 2 trees, no invented names, stated limits, coverage report, extraction eval | E01, E02, settled engine | OKR-3, OKR-4, OKR-13, OKR-7, OKR-14 |
| CAP-3 | **Generic checks**: small questions per step on 1 abstraction, on Haiku, asked where `needs` holds | E01, E03, step engine, settled engine | OKR-1, OKR-2, OKR-6, OKR-8 |
| CAP-4 | **Results file and report**: the raw results, the script checks of the answers and the report of the fail results | E01, E03 | OKR-1, OKR-2, OKR-3, OKR-6 |
| CAP-5 | **Eval documents** with planted failures, simple forms, expected abstractions and 1 plan outside software | E01, E04 | OKR-1, OKR-2, OKR-5, OKR-8, OKR-13 |
| CAP-6 | **Review skill and plain interface**, with its name and trigger | E05 | OKR-11, OKR-14 |
| CAP-7 | **BMad hook** through customization only | E06 | OKR-10, OKR-11 |
| CAP-8 | **Guide skill** | E07 | OKR-10 |
| CAP-9 | **System-scale rules** of correctness and performance | E08 | OKR-1 (later) |

## Epic map and release slices

The tickets hold the work as 2 phases. Phase 1 is the epic settled-engine, which writes the settled engine of D524 with no eval and no paid run, and phase 2 is the epic test-evaluate-fix, which is E09 below. The epics E01 to E07, the step engine and the extraction epic are what was written before the settled engine, and where their text differs from FR1 to FR31, the requirements and the epic settled-engine hold.

### Settled engine (phase 1)

CAP-1 to CAP-6 and CAP-8. Built, and it waits for the review of the maintainer. It wrote every change of the engine that D524 settles: 1 script for each failure with the ids of the questions and the names of the checks, the flows of UP and PF, the 4 added checks of D524 (o) with their fields and cases, the REST contracts, the input from code, the report, the guide and, last, the script tests, which run 1 time with the checklist. Checked by clean script tests, a clean checklist and the review of the maintainer. Draws on epic-settled-engine.

### E01: Prediction Failure end to end

CAP-1, CAP-2, CAP-3, CAP-4, CAP-5 (thin). It delivers, for the maintainer, the form of an abstraction with its type, the check declaration, which the step engine now holds (D519), the extraction of the eval documents, at least 1 per architect template (D467), the check on a misleading name on Haiku at low effort, the results file with the script checks of the answers, and the report with its coverage report derived by script (D501). Checked in the test phase when this check meets OKR-1, OKR-2, OKR-3 and OKR-8 on the raw results and the cost and time of the runs are recorded. Moves OKR-1, OKR-2, OKR-3, OKR-6, OKR-7, OKR-8, OKR-14. Needs nothing from another epic. Draws on epic-thin-slice.

### E02: Full extraction and coverage

CAP-1, CAP-2. It delivers every part form of a markdown document into both trees, the stated limits, the change mark of a modified part, the coverage report and the extraction eval, with template headings left out by project conventions. Checked when the coverage report lists 100% of the stated parts of each eval document and the extraction eval meets OKR-13. Moves OKR-3, OKR-4, OKR-13, OKR-7. Needs the forms of E01. Draws on epic-extraction-and-coverage.

### E03: The remaining generic judges

CAP-3, CAP-4. It delivers the checks of Unnamed Part Failure, among the inner abstractions of 1 enclosing abstraction (D426), and of Incomplete Mental Model, for a decision in several places and for data that several abstractions change, each on Haiku at low effort with held-out items (D493, D498). The second check of Prediction Failure, on an inner abstraction under the wrong name, came later by D521 (g). Checked when each check passes its own gate of FR12; a check that fails leaves the first release and does not block it (D510). Moves OKR-1, OKR-2, OKR-8. Needs E01 and E02. Draws on epic-generic-judges.

### Step engine

CAP-1, CAP-3, CAP-4, CAP-5, CAP-6, CAP-8. It rebuilds the engine of E01 to E07 by D519 and D520 in the building steps A to L of the architecture, and writes new eval documents for a part with no name. Written in phase 1 with 1 file for each check; the settled engine changes this to 1 script for each failure and 1 id for each question (D524). Draws on epic-step-engine.

### Extraction by scripts and small questions

CAP-2. It replaces the extractor agent before phase 2 (D523): a script reader for each fixed form, small questions with an agent each for the plain text, joins of equal names only, a stated owner for the check on data that several abstractions change, and the readable tree `found.md`. Written in phase 1 and nothing run (D495). Draws on epic-extraction-by-scripts.

### E04: Eval documents

CAP-5. It delivers fictional architecture documents in the templates of the architect of BMad, at least 1 per template, with a planted failure in each part form, 1 planted table-name failure, the forms the book calls simple, the expected abstractions, a held-out part, and 1 plan outside software, such as a house floor plan (D467). Checked when each planted failure and each simple form has its expected or forbidden line, and each document lists its expected abstractions. Moves OKR-1, OKR-2, OKR-5, OKR-8, OKR-13. Grows beside E01 to E03. Draws on epic-eval-documents.

### E05: The review skill, its interface, name and trigger

CAP-6. It delivers the review skill with the plain interface, a name that passes the host rules by a check at no model cost, and a description that triggers on the prompts of a writer of a technical document. Checked when a process outside BMad calls the review on an eval document and reads its result. Moves OKR-11, OKR-14. Needs E01 to E03. Draws on epic-skill-and-trigger.

### E06: The BMad hook spike

CAP-7. It delivers the design and 1 trial of the hook into the architect workflow of BMad, through `_bmad/custom/` only, before the release. Checked when the architect calls the guide and the review on 1 fictional brief. Moves OKR-10, OKR-11. Needs E05. Draws on epic-bmad-hook-spike.

### E07: The guide skill

CAP-8. It delivers the guide skill, built from the checks of the release, which ships in the first release (D501). Checked by OKR-10: the architect writes 1 fictional brief with the guide, and the review finds nothing, or nothing after 1 fix with the guide. Needs E05 for the review. Draws on epic-design-guide.

### E08: System-scale rules (later)

CAP-9. It delivers the rules of the book that reach a system and are not in the first release: Have a Single Owner across modules, Validate at the Boundary at the edge of a system and the threshold set by the business (backlog story 111, D426). Fail Fast and Looped I/O, with the loops of calls between services, moved into the first release (D524 o). After the first release.

### E09: Test, evaluate and fix for release

Phase 2, the epic test-evaluate-fix: it starts with the free trial of the file passing and then the free checks, each paid step on the go of the maintainer, and each paid run starts with no conversation behind it, which a script checks in the transcripts. It runs the tests, the extraction eval and the 3 runs of the whole eval suite on the raw results, measures cost and time, sets the results on the code cases beside stored results of the present review, only on cases that did not change since then, as a rough comparison (D524 t), and fixes the questions until each check passes its gate. The skill `run-eval` grades the raw results and counts the flips. It reads every key result.

### The order of the work

Documents are the main use of the first release, and code is an input for tests (D524 h). The code cases are the test bench of the questions, because a wrong answer there comes from a question and never from the reading of a document (D521 j). Phase 2 measures the settled engine of phase 1. The bars of the stages in numbers are open (OQ-23). What was tested on the questions, with the numbers behind OQ-23 and OQ-26, stands in `_bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md`, sections 1 to 7.

| Stage | What it must show before the next stage |
|---|---|
| 1. The code cases of this repository | First the flow of a part with no name on the public fields and public methods of classes, then on every kind of list, then the questions on a prediction failure. The questions and the decision on a name and on a part with no name hold on the code cases (D521 m), and each changed question has 3 runs of the present form and 3 of the new one on the same input (D521 i). |
| 2. Generic lists, which come from no code and no design document | The same questions, with no change of their words, find a part with no name and pass the clean lists there too, so they know abstractions and not only code. |
| 3. Documents | First the reading of the document holds, measured apart from the checks. Then the checks are read against the key results of this PRD. Then come the hook and the 1-round goal of OKR-10. |

The read of 1 real design document by UJ-4 does not wait for stage 3: it comes early, to look for causes and never to tune on it (D524 t). The comparison of both engines on all code cases is no stage of this release, and belongs to release 2 (backlog 209).

Release slices:

| Slice | Holds | Gate |
|---|---|---|
| Write phase | E01 to E07, the step engine, the extraction and the settled engine, written with no run (D495, D519, D524) | the review of the maintainer |
| Test phase | E09 on the written engine | each paid run on the go of the person who runs the session (INV-12) |
| First release, an alpha for the design documents of an architect (D524 h) | E01 to E07 as the settled engine changed them, with each check of FR12 only where it passes its own gate; the guide ships (D501) | OKR-1, OKR-2, OKR-3, OKR-4 at Passable (D510), OKR-8 at 0 for each judge kept (D501), OKR-10 at Passable (D510); `PF/misleadingName` passes its gate, and a failure of any other check drops that check and does not block the release (D510); the hook tried (E06); the version move and the message to the consumer |
| Later | E08; the types of code with their checks; outside this initiative, release 2 with the decision on the move of the code review (D524 t, backlog 209) | each by its own ruling or ticket |

E01 comes first in the order of writing, because the trials show that extraction and invented names, not the judges, decide the result, and 1 check with its extraction shows both. No pilot runs before the test phase (D495). The goal John is least sure of is OKR-10, because it rests on both skills and on the architect at once, and no run has measured a short Haiku judge with no verifier yet.

## Deferred decisions and risks

Each item marked OPEN is not decided by any ruling; this PRD does not decide it.

| Id | Decision or question | Status | Who settles it | Needed by |
|---|---|---|---|---|
| OQ-1 | Reuse the engine of the code review, or build a new engine | RULED, D474: a new engine beside the code review; no file of the code review is copied or changed. Whether the code review moves onto it is decided later (D501) | — | E01 |
| OQ-2 | The names of the 2 skills | RULED, D432: the review is abstraction-review and the guide is abstraction-guide | — | E05 |
| OQ-3 | The design of the BMad hook, within D432 | RULED in the architecture (D493); the trial entries stand in this repository's own customization folder, scoped to the fictional brief and removed after the trial (D432) | Winston; the trial of E06 | the release |
| OQ-4 | The field set of the abstraction and the list of types | RULED in part: type, `generic-abstraction` and a closed list (D503), and only `generic-abstraction` in the first release (D503); the field set is Winston's in the rewritten architecture | Winston | E01 |
| OQ-5 | The place of the check of a judge, and the split of backlog 84 into this initiative | RULED: 1 script for each failure, with 1 agent file for each question (D519, D524); the split of backlog 84 stays OPEN | Sofia for the split | E01 |
| OQ-6 | The guide as a core plus topic slices, and whether it ships | RULED, D501 and D525: the guide ships in the first release as 13 files, a general part, 4 files for software and the checks of the review; the topic slices of D509 stay out | — | E07 |
| OQ-7 | A screen before the checks | RULED: no screen (D501); the script asks a check only of an abstraction that holds what it needs (D511, D519) | — | E03 |
| OQ-8 | Where a specific rule clears a generic finding | RULED in part: no refuter or verifier (D501); a project narrowing and a decided finding are applied by script (D465) | Winston | E03 |
| OQ-9 | The model of the generic verifier | Retired: the engine has no verifier (D501) | — | — |
| OQ-10 | Whether the id of an abstraction stays stable after an edit of the document between 2 runs | RULED in the architecture (D493); a rename gives a new id, so a decided finding returns (D465) | Winston | E02 |
| OQ-11 | How the writer records a reason against a finding of a document | RULED, D465: an optional file of decided findings in the writer's project, passed through the plain interface, matched by script after the judges; a matched finding prints in its own section and is never dropped; a project narrowing stays apart (D465) | — | E05 |
| OQ-12 | Which candidates leave the first release | RULED: WM1 and CF1 leave (D503); Fail Fast, Leaked Details and Looped I/O join (D524 o); each check stays only where it passes its own gate, and only a failure of `PF/misleadingName` blocks the release (D510) | — | before E03 |
| OQ-13 | The bands of the OKRs of 2026-12-17 | RULED, D510, for OKR-1 to OKR-7 and OKR-11 | — | E01 |
| OQ-14 | The cost compare: plan estimates against measured cost | RULED, D510: each paid run compares its own plan with its measured cost per stage; the trial numbers are a bound only; a run past 2 times its estimate stops until the maintainer approves a new one | — | E09 |
| OQ-15 | The source of the current internals of the abstraction for an existing abstraction that a document modifies, or a partial mark only | RULED in the architecture (D493) | Winston | E02 |
| OQ-16 | Whether a table gets its own type | RULED for the first release, D503: no type beyond `generic-abstraction`; whether table abstractions pay is read on the planted table-name failure of E04 | — | E02 |
| OQ-17 | The reframe of story 4.6 as Unnamed Part Failure among the inner abstractions of 1 enclosing abstraction | RULED, D426 (FR15) | Sofia | E03 |
| OQ-18 | The message to the consumer with the release version | OWED at the release; no message is sent before it | Sofia records it; the maintainer sends it | the release |
| OQ-19 | Whether the Workflow tool is dropped for another runner after the release | OPEN, backlog question (D474) | the maintainer | after the release |
| OQ-20 | The bands of OKR-7 Good and Excellent, OKR-10, OKR-13 and OKR-14 | RULED: D509 takes the bands of this PRD for cost, extraction and time; D510 makes OKR-10 at Passable a gate of the first release | — | E09 |
| OQ-21 | Whether the test phase brings back a refuter, a verifier or a grouping of calls | OPEN until measured results; D498 and D501 allow it | the test phase, then a ruling | E09 |
| OQ-22 | Whether the code review moves onto this engine | OPEN, decided later; the precision of the raw results is the evidence (D501) | the maintainer | after the release |
| OQ-23 | The release number for quality, and the bars of the stages before it | RULED, D524 (w). Before the ruling: The proposal is at least 60% of the failures found and at most 5% of the clean abstractions reported, on cases that nobody has read. The maintainer left it open. It is ruled when the numbers of the real skill stand. Until then every goal stays as written, such as 0 flips (D501, D510), although no measured form reaches 0 flips, and none is lowered. Whether an alpha (D524 h) is released by the same bands is part of this question. By the gates as written, `PF/misleadingName` blocks the release where it reports 1 simple form or changes 1 result, and its earlier form did both | the maintainer | before the release gate is read |
| OQ-24 | Whether the review takes a branch, a pull request, a commit or files as input, as the code review does | RULED: yes, for tests, and documents and free text too (D524 h, FR30). The settled engine gathers the decisions and the callers from code for the added checks (FR28); the check on data that several abstractions change finds nothing on code until a script also gathers the writers | — | phase 1 |
| OQ-25 | Whether the full code eval suite runs on the new engine | RULED: it runs in release 2, together with the comparison of both engines on all code cases (D524 t, backlog 209), and story 10.45 is dropped. Only the failures that the new engine knows are graded, and the grade names each failure that it does not know, so a missing check never counts as a clean line. The run waits for its own go | — | release 2 |
| OQ-26 | Which gain is large enough to bring in Sonnet | RULED for the first release: Haiku only (D521 u, D524 c, NFR4). The numbers of Haiku against the mix with Sonnet stand in the analysis of the evidence, for a later release | — | — |
| OQ-27 | Whether the report also gives a suggestion, such as a rename or a split | RULED: no (D524 j). A suggestion on how to fix a finding needs a view of the code around it, does not hold for any abstraction, and belongs to another skill. INV-6 stays | — | — |
| OQ-28 | Whether code or a design may keep a failure as a trade-off, such as for performance, and how a finding shows that | RULED, D524 (m): the finding is reported, and who uses the report decides; a writer can record the reason in the file of decided findings (D465) | — | — |
| OQ-29 | INV-5 says that every finding names a cognitive failure of the book, while Fail Fast and Looped I/O belong to correctness and performance | OPEN. Proposed wording: "Each finding of the generic review shall name 1 failure or quality of the book and its place". INV-5 stays as written until it is settled | the maintainer | before the release |
| OQ-30 | Whether `LI/oneRequestForEachItem` passes where the source says that the called system takes only 1 item | RULED, D524 (o): it passes, because no better request exists there | — | — |
| OQ-31 | Whether `FF/failureToldAsSuccess` and `LI/oneRequestForEachItem` run only on abstractions of software, since they run on what an abstraction holds and never by a scale or a role | OPEN. The book is silent on correctness and performance beyond software (D426) | Winston; the maintainer | before the measure on generic lists |
| OQ-32 | Whether the alpha gets a goal for the worth of a finding on a real design document, such as the share of findings that its reader would act on | RULED, D524 (w). Before the ruling: UJ-4 reads such findings with no number, and OKR-2 counts only the forms that somebody listed as simple | the maintainer | before the graded runs on the documents |
| OQ-33 | Whether a finding that the architect answers with a recorded reason counts as closed for OKR-10 | OPEN. UJ-1 allows a recorded reason, and OKR-10 asks for 0 fails, so 1 wrong finding on a sound design fails the goal as written | the maintainer | before the run of OKR-10 |

Risks to the whole:

| Risk | Level | What is done |
|---|---|---|
| A wrong early answer goes down the chain of steps, and a split of 1 question can be too fine | high | the steps are graded apart on frozen answers, and the checks on a part with no name and on a misleading name as 1 question are compared on the same files (story 10.24) |
| Precision with no verifier: a false fail reaches the architect and costs a rework of a sound design | high | OKR-2, OKR-3 and OKR-8 on the raw results gate each check (FR12); the input gate, 1 small question per call and the closed answer keep noise low (NFR3); a check whose measure fails leaves by its gate (NFR4) |
| The questions were shaped on the lists that measure them, so their numbers fall on new lists | high | stage 2 uses lists that shaped no question, and the release number of OQ-23 is read on cases that nobody has read |
| The added checks are not measured, and the architect read both halves of the code cases to find their exceptions, so a count on them flatters the questions | high | their numbers are marked as guesses, new cases are written for a clean measure, and each check has its own gate (FR12) |
| Extraction loses or invents, so the review reports the extractor | high | INV-3, INV-4, FR6, FR8; the extraction eval measures it before any judge (OKR-13), and the coverage report shows every drop (OKR-4) |
| The one-shot goal depends on the guide, the review and the architect at once | high | OKR-10 is read end to end through the hook, beside OKR-1 so a review that finds nothing by missing failures does not count |
| Call volume and time: 1 abstraction per call multiplies the calls, and the thinking of Haiku adds time | medium | OKR-14 and NFR9 measure it; a grouping of calls is weighed again only where the time is too long (D498) |
| A short question on 1 abstraction loses context that made a name fine, such as a heading of a fixed template | medium | the narrowings of the project run by script before any call (FR9, D430, D465), so no judge sees them |
| Words that a judge wrote stand in the `why` of a finding and can carry a fix | medium | INV-6: no fix field, and the eval counts a direction in a `why` as a defect of the check |
| Some stories of E09 still name questions and setups that the settled engine replaced | medium | Sofia corrects them before the first paid run |
| The eval documents flatter the checks, because their planted names deny their own text and real documents rarely do | high | UJ-4 reads the findings on a real design document, and OQ-32 asks for a goal on it |
| The Haiku prices in the CLI may be wrong, so every dollar estimate for Haiku is weak | medium | NFR1: a measured run confirms the prices before an estimate is trusted |
| 1 business rule stated in several sections reads as several copies in the code | medium | D522: places that agree pass, also where no owner is named; a finding stands only where the places give different answers or the text says that 2 or more abstractions each make the decision on their own |
| A loose `needs` asks a check of abstractions it cannot judge, and a step with no third answer then guesses | medium | a test per check of the abstractions it reaches on the eval documents, at no model cost; the gate fails the check through OKR-2 |
| Taste the book does not state: counts, depth with no forecast, 1 dimension across enclosing abstractions | medium | INV-7, FR15, never-list of the scope |
| The reach of the book to the structure of a document and to things outside software rests on "any named whole", and the book's illustrations stop at rooms, menus, kitchens and cars; a planet does not appear in the book | low to medium | D426 rules the reach; the plan outside software in E04 tests it; illustrations stay illustrations |
| The fast question at low effort is a design choice of this repository, not a rule of the book | low | the judge bodies do not claim that the book asks for it (INV-7) |

## Calls made with no person present

- The update of 2026-12-26 takes D524 (q) to (s) and the built state into the requirements: FR10 to FR12, FR17, FR24 to FR26, OQ-6 and OQ-30. It adds OQ-32 and OQ-33 as open questions, lowers no goal and decides no open number.
- The update of 2026-12-25 keeps every requirement id and every band. It takes the mapping and the ids of D524, the check of D521 (g), the 2 lists of a class of D521 (z) and the pass of D522 into the requirements.
- A later update of 2026-12-25 takes D524 (h) to (p) into the requirements: the 6 slots, the flows of UP and PF, the 8 checks and their names, the closed sets, the REST contracts, code as an input for tests, no filter before the report and Haiku only. It adds FR28 to FR31, closes OQ-26 and OQ-28 and opens OQ-29 to OQ-31. The 7 check names beyond `PF/misleadingName` are the proposal of the architect.
- NFR4 reads D524 (c) and D521 (u) as Haiku for every question of the first release, so the older move of a failed step to a larger model (D498, D519) does not apply to it.
- The BMad template `prd` was used, because the work is 1 initiative with several capabilities that share the abstraction, the judge declarations and the invariants.
- The template keeps requirement ids out of an initiative PRD; this PRD holds FR1 to FR27 and NFR1 to NFR10 because the caller asked for them, and adds the sections Functional requirements, Non-functional requirements and Calls made.
- The success measures stand as OKRs with 3 bands, as the template asks; the bands of 2026-12-17 stand in D510 where their key result still measures the same thing, and D509 and D510 rule the new bands (OQ-20).
- The OKRs are read on eval documents, not in production, because no production use exists before the release.
- The epic map is provisional and names the current epic folders it draws on, because Sofia reworks the tickets after Winston.
- The update of 2026-12-18 keeps the ids of the kept and rewritten key results and requirements, retires OKR-9, OKR-12, FR14 and FR18 without reuse, and adds OKR-13, OKR-14, NFR9 and NFR10, so a ticket that cites an id still finds it or finds it retired.
- OKR-10 is rewritten from an A/B of the guide into the goal of 1 round of D501, and its Passable band is a gate of the release by D510, because D501 makes that goal the reason for the release.
- OKR-1 is read in each of the 3 runs, not in 2 of 3, because a judge kept in the release has 0 flips, so the 3 runs agree.
- OKR-4 stays beside the new OKR-13: OKR-4 shows that the coverage report is complete, and OKR-13 shows that the extraction is right.
- The results file keeps the pass results beside the fail results, because D501 makes the raw results the output and the flips of OKR-8 are counted on every pair.
- D510 stays the gate of each judge, with the flips of D501 added to it.
- The consumer gets no message before a release.
- The decider of the consumer is a user who reads the checks as evidence, never authority, as the caller framed it.
- Only quotes that the book report verified on 1 manuscript line are used.
- The maintainer's word "planet" is kept as the goal of D426, and the book report's note that the book does not show it is carried as a risk.

## Assumptions

- `[ASSUMPTION: an eval architecture document of about the size of the trial document is a fair base for OKR-7 and OKR-14; affects OKR-7, OKR-14.]`
- `[ASSUMPTION: small questions on Haiku at low effort, with the input gate and 1 abstraction per call, reaches 0 fails on simple forms with no verifier; affects OKR-2, OKR-8 and the release; where they do not, the check leaves by its gate (NFR4).]`
- `[ASSUMPTION: a review of 1 architecture document at 1 abstraction per call finishes in a time the architect can wait for at its step; affects OKR-14 and D498.]`
- `[ASSUMPTION: the Incomplete Mental Model checks can run on a document with the data a script sends them, such as the other places of a decision or the writers of 1 part; affects FR12 and E03; a check whose data does not stand in a document fails its gate and leaves the release (D510).]`
