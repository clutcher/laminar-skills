---
type: epic
title: "The rulings on the open points of the write phase"
parent: initiative-review-any-abstraction
covers: [CAP-1, CAP-2, CAP-4, CAP-5, CAP-8]
okrs: []
invariants: [INV-1, INV-2, INV-3, INV-4, INV-7, INV-12]
sources: [docs/records/decisions.md]
after: []
refined: true
risk: high
status: done
---

# The rulings on the open points of the write phase

## Description

D516 settles 7 open points, (a) to (g), that the write phase left open. This epic writes them into the engine, its texts, its eval cases and the rule of the 1-round goal, before the first run of phase 2. D517 adds 2 rulings on the built tree: `under` follows the tree, and the scope of a decided finding for 1 abstraction is named `abstraction`. Nothing runs here (D495).

## Outcome

The frozen abstractions files of phase 2 are built on the ruled tree, the script gives on every run what the extractor no longer has to, and the report says which fail results block.

## Invariants

- **INV-1 — No client words:** Every file of this epic shall name a project only as "the project" or by its project alias.
- **INV-2 — No project code:** Every file of this epic shall hold no code of a project.
- **INV-3 — No invented owner:** IF the source states no owner for a rule, THEN the engine shall name no owner that the source does not state.
- **INV-4 — No invented names:** IF the source states no name for a part, THEN the engine shall add no name.
- **INV-7 — Book only:** Each check shall rest on a sentence of the book or on a recorded ruling of the book's author.
- **INV-12 — Paid runs within limits:** Every paid run shall follow the spending limits of `.claude/rules/session-work.md`, section 3.

## Requirements

- **E12-REQ-01 — Section tree:** WHERE a document states an abstraction under a heading and states no enclosing abstraction of it, the script shall make it an inner abstraction of the abstraction of that heading (D516 a).
- **E12-REQ-02 — Eval tree:** The expected tables and case files of the eval documents shall hold the tree of E12-REQ-01. The simple form of check IM2 on a declared shared contract (D516 a) is replaced on 2026-12-24 by D522, because such a text names no owner.
- **E12-REQ-03 — Rule line:** WHEN a heading holds a `Rule:` line under it, the heading script shall set the decision on the abstraction of that heading, and the extractor shall return no abstraction for that line (D516 b).
- **E12-REQ-04 — Frontmatter defaults:** The rules of the review scripts shall state that `DEFAULT_MODELS` and `DEFAULT_EFFORT` hold for the code review only (D516 c).
- **E12-REQ-05 — Goal bands:** The rule of the 1-round goal shall hold the bands of D509 and D510 only, shall keep the step that marks the cause of each fail, and shall count a document that dodges its brief as a fail (D516 d).
- **E12-REQ-06 — What blocks:** The report shall state in 1 line that a PF1 fail blocks and that every other check informs (D516 e).
- **E12-REQ-07 — Listed skips:** WHEN the code-run way in skips test code or a file it cannot read, the coverage output shall list what it skipped (D516 f).
- **E12-REQ-08 — Short extractor:** The extractor body shall hold at most 639 words, which the first extractions measure, and it shall be cut again only where they show a miss that the length explains (D517 c); its rules of form shall stand in script checks (D516 g).
- **E12-REQ-09 — Under follows the tree:** WHEN the option `--under` of the plan or a narrowing line `leaves out under` names an id, the script shall reach an abstraction where it, or an abstraction on its chain of enclosing abstractions, has that id or an id below it by whole segments (D517 a); the scope of a decided finding for 1 abstraction shall be named `abstraction`, and the script shall refuse `item` (D517 b).

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **12.1** | The tree of the section in the script | E12-REQ-01 | INV-3, INV-4 | [] |
| **12.2** | The Rule line in the heading script | E12-REQ-03 | INV-3, INV-4 | [] |
| **12.3** | The rules of form as script checks | E12-REQ-08 | INV-3, INV-4 | [] |
| **12.4** | The report line on what blocks | E12-REQ-06 | INV-1 | [] |
| **12.5** | The list of what the code-run way in skips | E12-REQ-07 | INV-2 | [] |
| **12.6** | The eval cases on the tree of the section | E12-REQ-02 | INV-1, INV-7 | [] |
| **12.7** | The skill texts on the new script behavior | E12-REQ-01, E12-REQ-03, E12-REQ-06, E12-REQ-07 | INV-3 | [] |
| **12.8** | The short extractor body | E12-REQ-03, E12-REQ-08 | INV-4, INV-7 | [] |
| **12.9** | The rule on model and effort defaults | E12-REQ-04 | INV-1 | [] |
| **12.10** | The counting rule of the 1-round goal | E12-REQ-05 | INV-1, INV-2, INV-12 | [] |
| **12.11** | Under follows the tree | E12-REQ-09 | INV-3, INV-4 | [] |

## Done when

- Each story is written with its tests, and nothing was run (D495).
- In phase 2, the unit tests, the integrity pass and the checklist run clean on these files (story 10.1).
- In phase 2, the short extractor body has its wording-test record (story 10.3) and its extraction measure (story 10.15).

## Boundaries

- Non-goal: no change of the question or the rules of any judge body.
- Non-goal: no change of the code review (INV-10 of the initiative).
- Non-goal: no run of any test, check, eval or paid call in this epic (D495).
- Touch point: the runs of phase 2; owner: epic-test-evaluate-fix.

## Notes on the critical review

The rulings below settle the points of the critical review that move an id or a tree. They change stories 12.1, 12.2 and 12.3, and hold before any abstractions file is frozen.

- **Rule with no owner:** a rule whose stated owner is not found as an abstraction of the design tree stands in the document tree, under the heading of its section. The tree then never depends on a guess of the extractor.
- **Owner that is a heading:** a stated owner is searched in the design tree first. Where it is not there and exactly 1 heading has that name, that heading is the owner, wherever it stands. Where 2 or more headings have it, the lookup fails and the nearest heading applies.
- **Name that is a heading:** an extracted abstraction with no decision and no stated owner, whose name is the name of exactly 1 heading, is that heading, whichever line the extractor cites. A name that stands on a heading line, as the first part of the heading before a dash, a colon or a bracket, such as `AD-1`, is that heading too. This removes the 3 names that stood beside their own heading.
- **1 name in 2 batches:** 2 extracted abstractions with 1 name, no stated owner and different headings stay 2 where each states a visible part of the abstraction or internals of the abstraction. They join only where 1 of them states neither.
- **`Rule:` line that is not whole:** a `Rule:` item with nested items stays with the extractor, because its first line is only a part of the rule. In a quoted list, the rule ends before the next list marker, and the rest stays a stated part.
- **Order:** the abstractions of a file stand in the order of the line of their name, and a heading comes first on a tie.
- 2026-12-30 — closed by D526 (b): released with 0.80.3, which is its proof. The list of unread files moved to story 7.12.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md, section Capabilities
- source — docs/records/decisions.md, D516, D517, D495

## Notes

- Decision: 2026-12-23 — sliced from D516 as 1 epic of 10 stories, because (a) to (g) cross 3 epics whose stories are in review.
- Decision: 2026-12-23 — 2 lanes that edit no file in common: builder A writes script code in the order 12.1, 12.2, 12.3, 12.4, 12.5; builder B writes prose, the agent body, eval cases and records in the order 12.9, 12.10, 12.6, 12.7, 12.8. Story 12.7 waits for 12.1, 12.2, 12.4 and 12.5, and story 12.8 for 12.2 and 12.3, because each text states what a script does.
- Decision: 2026-12-23 — story 12.3 follows 12.2, and 12.2 follows 12.1, because the 3 edit the same extraction scripts and their tests.
- Decision: 2026-12-23 — the stories are refined for the write phase without a separate approval of each, because the rulings of D516 are accepted and D495 runs the write phase without asking.
- Assumption: a design abstraction that goes under a heading keeps the tree `design` and its id; only the links between the 2 abstractions change (story 12.1).
- Assumption: the case that takes the IM2 simple form is the migration plan of the pet shop (story 12.6).
- Decision: 2026-12-24 — story 12.11 is added for D517 (a) and (b), and it follows 12.1 and 12.7, because it changes the tree match of the one and the texts of the other.
- Decision: 2026-12-24 — the extractor body of 639 words is accepted (D517 c), and E12-REQ-08 states it.
- Decision: 2026-12-24 — D519 and D520: the rulings of D516 and D517 stay; epic step-engine rewrites some of the code that holds them. A requirement marked as replaced holds only as the record of what phase 1 wrote first.
- Decision: 2026-12-24 — D523 removes the extractor agent: E12-REQ-08 on the length of its body is void, and each requirement that names a return of the extractor holds for the scripts of epic extraction-by-scripts or falls away. D523 (d) replaces part (a) of D516 for a thing that only stands below a heading.
- Decision: 2026-12-25 — by D522: no finding of any check blocks and none carries a severity, so E12-REQ-06 is void. The key `blocks` and the line of the report on what blocks are removed.
