---
id: 16
type: story
title: "The sort of the rules of today's code judges into the 3 layers"
parent: epic-thin-slice
covers: [E01-REQ-17]
okrs: [OKR-12]
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The sort of the rules of today's code judges into the 3 layers

## Description

Each rule of today's code judges is sorted against the book into the laminar layer or the code-convention layer, so the migration test counts only laminar rules and a miss on a code convention is no miss of the generic review (D465). It stands before the migration test.

## Requirements

- **E01-REQ-17 — Layers of today's rules:** Each rule of today's code judges shall be sorted into the laminar layer or the code-convention layer with its book sentence.

## Invariants & Boundaries

- Binding invariants: `INV-7` (book only), `INV-10` (code review unchanged)
- Must not change: the code judges, their rules and their eval cases.
- The result is a table in the records of the maintainer setup, not a shipped file of the plugin.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-17 | The rules of the method judge | Each rule with a layer | Count against the rules of the body |
| E01-REQ-17 | Each laminar rule | A book sentence that returns 1 or more from `grep -c -F` | Quote check of `.claude/rules/prose.md`, section 6 |
| E01-REQ-17 | A rule the book does not settle | Listed for the author | Read |

Verify: Count the rules of the method judge and the rows of the table, read that they are equal, and read that each laminar row quotes a book sentence that the manuscript holds.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR27, OKR-12
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-19, section Explicitly deferred decisions
- source — docs/records/decisions.md, D432, D465, D474

## Notes

- Paid runs: none; an Opus read of the book is session work under the limits of the person who runs the session.
- The book and every rule narrower than the book are the book's author's; this story proposes a layer and never rules on a rule the book does not settle (`.claude/rules/decider.md`, section 3).
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Kept: 2026-12-18 — the sort of today's rules into the 3 layers stays as written (AD-19, D465).
- 2026-12-30 — Open: no line records that the rules of the method judge and the rows of the table are equal and that each laminar row quotes a sentence of the book.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read that the rules of the method judge and the rows of the table are equal and that each laminar row quotes the book.
