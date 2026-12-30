---
id: 8
type: story
title: "The eval cases of the extraction"
parent: epic-extraction-by-scripts
covers: [E14-REQ-31, E14-REQ-32, E14-REQ-33, E14-REQ-34, E14-REQ-35]
okrs: []
invariants: [INV-1, INV-2, INV-5, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [1]
refined: true
hitl: true
risk: high
---

# The eval cases of the extraction

## Description

Story 14.8 of the extraction by scripts and small questions (D523). `R/` stands for `plugins/laminar/skills/abstraction-review/`, `D/` for `R/scripts/extract/document/`, and `T/` for `.claude/skills/run-checklist/tests/abstraction-review/`. The design stands in the architecture, section The extraction by scripts and small questions, whose section numbers this story names.

## Files

- plugins/laminar/evals/abstraction-review/solution-design-of-a-cheese-shop-delivery/ (new)
- plugins/laminar/evals/abstraction-review/prd-of-a-stationery-shop-loyalty-card/ (new)
- the `expected-abstractions.md` and expected files of the present cases
- the README of the evals

## Requirements

- **E14-REQ-31 — 2 new cases:** The eval cases `solution-design-of-a-cheese-shop-delivery` and `prd-of-a-stationery-shop-loyalty-card` shall hold the parts and the expected and forbidden results of the tables of this story, each with `expected-abstractions.md` with the relations, the checking texts, the possible pairs and the not-read lines.
- **E14-REQ-32 — Fresh domain:** Neither new case shall reuse the example of `found.md` or of a question file: toys, bakery, tickets, museum, bicycle, lamps, books, flour.
- **E14-REQ-33 — Present cases:** The expected files of the present cases shall follow sections 6.4, 6.6 and 6.7 of the architecture, as section The present cases of this story lists.
- **E14-REQ-34 — A person reads a flip:** No line of PF1, UP1, IM1 or IM2 shall change from *expected* to *must not appear* or back without a person who reads it.
- **E14-REQ-35 — Held-out part:** The held-out part of a case stays closed to whoever tunes a question (E13-REQ-21).

## Tests to write

- the document check of the skill `run-eval` on the cases

## The cases

### `solution-design-of-a-cheese-shop-delivery`, about 250 lines

It holds a C4 diagram in PlantUML with 1 boundary, a Mermaid sequence diagram, a GraphQL type, 2 SQL tables with a foreign key, a Java class with a cut body, a table of services with an owner column, a table of approvers, and plain text.

| It must hold | It proves | Expected |
|---|---|---|
| 1 service as *Delivery Planner* in the text, `DeliveryPlanner` in the code and `delivery-planner` in a table | the name key | 1 abstraction with 3 places |
| 2 services that each work out the same cooling surcharge in 2 distant sections | rules and `by` | IM1 finding |
| the table says that the stock service owns `cheese_stock`; the text says that the returns job writes it too | `owns` | IM2 finding that names the owner |
| a third writer that asks the stock service in the sequence diagram | `asks` through a diagram | it is not named in the finding |
| *Courier service* and *Couriers service*, which both change the tour on their own | a possible pair | IM2 result `to consider` |
| the column `status` in both tables | no join of 2 things | 2 abstractions |
| a heading *Schemas and diagrams* that only collects blocks | heading rule (d) | must not appear: UP1 on this heading |
| an approver table with a column *Team* | a team is no owner | no `owns` relation |
| a SQL column whose comment says something else than its name | a comment as internals | PF1 finding |

### `prd-of-a-stationery-shop-loyalty-card`, about 220 lines

It holds the parts of a PRD, acceptance criteria, a test list, a nested list of 3 levels, a Mermaid flowchart, a picture and a fence with no form word.

| It must hold | It proves | Expected |
|---|---|---|
| the rule *a card earns 1 point per full euro*, and a test that expects 1 point for 50 cents | (e) of D523 | IM1 finding |
| the rule on the end of points, and a criterion that expects the same end | an equal check | must not appear: IM1 |
| the nested list: *Card*, *Points*, *Point history* | levels of a list | 3 enclosed abstractions |
| a group in a list whose items are details of 1 unnamed part | UP1 on list names | UP1 finding |
| a flowchart that puts *Point history* in another box than the list does | 2 stated enclosing abstractions | 1 abstraction under the box, the other printed |
| the picture and the fence with no form word | not read | both in `NOT READ` |
| a writer whose way is not said, beside no owner | the question of IM2 | `to consider` |

Both cases need `expected-abstractions.md` with the relations, the checking texts, the pairs and the not-read lines. The form of that file gets 3 small tables for the last 3. Neither case may reuse the example of `found.md` or an example of a question file: toys, bakery, tickets, museum, bicycle, lamps, books, flour.

### The present 16 cases

No frozen `abstractions.json` exists yet, so nothing frozen is lost. The expected files change so:

- **All 16 `expected-abstractions.md`:** a review of the rows against section 6.4. The boxes of the 7 Mermaid blocks mostly also stand in the text and keep their heading; a box with no row, item or statement loses it.
- **`arch-epic-of-tea-shop-gift-cards`:** its SQL block is an `ALTER TABLE` with a comment. The expected line on `refunded_amount` stays, and the comment is its internals. The 3 states keep their heading, because a list describes them.
- **The cases with a column on ownership:** `arch-enterprise-of-a-shop-group`, `arch-spine-of-a-garden-shop`, `migration-plan-of-pet-shop-order-history`, `postmortem-of-a-furniture-shop-checkout-outage`, `production-readiness-of-hardware-shop-click-and-collect`, `security-review-of-cosmetics-shop-accounts` and `solution-design-of-instrument-shop-rentals` hold a header with *owner* or *owns*. Package 8 reads each and adds an `owns` relation only where the cell names the one that makes the changes. The held-out part of the instrument shop stays closed to whoever tunes a question.
- **The cases with an IM2 line:** where the text names an owner, the expected why names it. The line itself stays.
- **Sentences that only check a rule:** they leave the decisions of the expected files and enter the checking texts.

No line of PF1, UP1, IM1 or IM2 may change from *expected* to *must not appear* or back without a person who reads it.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-5`, `INV-7`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D523, and D519 for the agent of each question; phase 1 writes only and runs nothing (D495), so tests are written here and run in story 10.1.

## Verification

| Case / ID | Check Method |
| --- | --- |
| E14-REQ-31 | Read against the files; the cases are graded in phase 2 |
| E14-REQ-32 | Read against the files; the cases are graded in phase 2 |
| E14-REQ-33 | Read against the files; the cases are graded in phase 2 |
| E14-REQ-34 | Read against the files; the cases are graded in phase 2 |
| E14-REQ-35 | Read against the files; the cases are graded in phase 2 |

Verify: Done when the 2 new cases and the changed expected files stand written, each requirement is read against them, and a person read each line that changed between expected and forbidden.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-by-scripts/epic-extraction-by-scripts.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The extraction by scripts and small questions
- source — docs/records/decisions.md, D495, D519, D523

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495); `node --check` on an edited script is allowed.
- The builder loads `laminar:code-style` before it writes code.
- Decision: 2026-12-24 — the cases prove D523 (c) to (f); no frozen `abstractions.json` exists yet, so no frozen file is lost.
- 2026-12-24 — written in phase 1 (D495, D523), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Commit: 11b63276.
- Decision: 2026-12-24 — each question stands only in its agent file, so the question files in the skill and the generator that this story names are gone (D519).
- 2026-12-30 — stays open: no graded run is clean (release 0.80.3: 75 of 113 planted failures kept in 1 run, local, not published), and no record shows that a person read each line that changed between expected and forbidden.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and the read by a person of each line that changed between expected and forbidden.
