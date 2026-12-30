---
id: 6
type: story
title: "The eval cases on the tree of the section"
parent: epic-rulings-of-the-write-phase
covers: [E12-REQ-02]
okrs: []
invariants: [INV-1, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: high
---

# The eval cases on the tree of the section

## Description

The expected tables leave a design abstraction with no stated owner at the top of the design tree, and the IM2 simple form on a shared contract is never sent, because its document states 1 writer. Kind of work: eval cases and their README (builder B).

## Requirements

- **E12-REQ-02 — Tables:** Each `expected-abstractions.md` shall give, in `Enclosing abstraction`, the heading of the first line of each abstraction for which the document states no owner.
- **E12-REQ-02 — README:** The README shall state that rule where it says what a reader names.
- **E12-REQ-02 — Ids:** The tables and case files shall keep the id of each design abstraction.
- **E12-REQ-02 — Planted UP1:** Each UP1 planted failure and simple form on a heading shall stand on a heading with 1 or more inner abstractions, or the builder shall name the line that does not.
- **E12-REQ-02 — Old IM2 line:** The line H-F3 shall leave `production-readiness-of-hardware-shop-click-and-collect/held-out.md` and `judges/im2-held-out.md`.
- **E12-REQ-02 — New IM2 line:** The held-out part of the migration plan of the pet shop shall state 2 named writers of a store that it declares their shared contract, with 1 forbidden IM2 line on that store in its `held-out.md` and in `judges/im2-held-out.md`. *Replaced on 2026-12-24 by D522: a shared contract of its writers names no owner and passes nothing in IM2.*
- **E12-REQ-02 — Reread:** The builder shall read each expected and forbidden line whose abstraction now has a heading as enclosing abstraction, and shall report each line whose claim the heading name changes.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-7`
- Held-out text is quoted in no judge body and tunes nothing.
- Not covered: the frozen `abstractions.json` files (story 10.16), a new planted UP1 failure, and any judge body.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| Tables | Given each case folder | Then no abstraction under a heading has an empty `Enclosing abstraction`, other than the document root | Read |
| New IM2 line | Given the migration plan | Then the store has 2 `writes` rows from 2 abstractions, so the `requires` of IM2 holds | Read |
| Planted UP1 | Given the lines of `judges/up1.md` and `up1-held-out.md` | Then each heading has an inner abstraction | Read |

Verify: Read the cases against each row; the integrity pass is written for and not run here (D495), and story 10.1 runs it.

## Notes

- Ruling on the ids: a design abstraction whose name is the text of its own heading line is no second abstraction, by story 12.3. Its row goes, the row of the heading takes its inner abstractions and stated fields, and each eval line that cites its id cites the id of the heading. The ids of its inner abstractions lose the segment of the heading. Every other design id stays.
- Settled by the critical review: an extracted abstraction with no decision and no stated owner, whose name is the name of exactly 1 heading, is that heading, whichever line the extractor cites (epic, Notes on the critical review), so the script keeps no `design:/src-db`, `design:/order-service` or `design:/delivery-service` beside its heading. Story 10.16 reads the names `customer-api` and `price-list` of the shop group in the frozen file before any eval line on them counts.
- Ruling on IM2: the answer section of the judge follows its own rule on a declared shared contract, so its list of writers is empty there. Story 12.8 writes it, with the extractor body.
- Files: under `plugins/laminar/evals/abstraction-review/`, `README.md`, the `expected-abstractions.md` of the 13 cases, the migration plan `document.md` and `held-out.md`, the production-readiness `held-out.md` and `judges/im2-held-out.md`.
- The lines that move in the migration plan shift by the new sentences: check every `Lines` cell of that case.
- The abstraction of the old line, `design:/pickup-status-table`, stays in the production-readiness table; only its IM2 line goes.
- Assumption: the migration plan takes the line, because no document declares a shared contract of 2 named writers today. Its held-out part is `Communication and decommission`.
- No test is new: these are data files, read by the tests and the integrity pass that stand.
- 2026-12-30 — stays open: the read of the cases against each row has no record.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read of the cases against each row.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-rulings-of-the-write-phase/epic-rulings-of-the-write-phase.md, section Requirements
- source — docs/records/decisions.md, D516, D495
- 2026-12-23 — written in phase 1 for the rulings of D516 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 11b63276.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (the integrity pass of the eval cases), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
