---
id: 28
type: story
title: "The findings of 2 checks at 1 place are joined, and the report holds the new kinds"
parent: epic-settled-engine
covers: [E15-REQ-27, E15-REQ-29]
okrs: []
invariants: [INV-7, INV-8, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [2]
refined: true
hitl: false
risk: medium
---

# The findings of 2 checks at 1 place are joined, and the report holds the new kinds

## Description

A list of pairs joins the findings of different checks by the same cited place, by the table of section 15: the leading check, 1 entry or 2. An entry that names 2 failures counts for both in a grade. The report puts the findings of FF, LI and LD under their kinds.

**Files.**

- plugins/laminar/skills/abstraction-review/scripts/results/JoinedFindings.mjs and the files of render/ that hold the kinds of findings

**Depends on:** 15.2. **May run beside:** 15.3, 15.11 to 15.14, 15.25 to 15.27, 15.29.

## Requirements

- **E15-REQ-27 — Join across checks:** WHEN 2 checks see the same at the same cited place, the report shall show the entries of the table of section 15 of the flows.
- **E15-REQ-29 — Join only the same thing:** Two findings shall join only where they are about the same thing, so 2 rules on 1 line give 2 findings (D524 s).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-8`, `INV-10`
- Must not change: No file of the code review changes (INV-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-27 | Stored findings of each pair of the table | The entries of the table | Run by hand at no model cost |
| Both stay | PF and FF on 1 text, FF and LI on 1 call | 2 entries | Run by hand |
| E15-REQ-29 | 2 findings of 2 rules on 1 line | 2 findings | Script test |

Verify: Done when stored findings of each pair of section 15 give the entries of its table.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, sections 7 and 15
- source — docs/records/decisions.md, D524

## Notes

- The grade side of an entry with 2 failures is story 15.15.
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Done: `.claude/skills/run-checklist/tests/abstraction-review/report-entries.test.mjs` and `.claude/skills/run-checklist/tests/abstraction-review/finding-join.test.mjs` pass, and a run by hand of `createReportEntries` on 1 finding of each pair of section 15 gives the entries of its table.
