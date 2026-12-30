---
id: 16
type: story
title: "The grader prints held-out lines only as counts"
parent: epic-settled-engine
covers: [E15-REQ-20]
okrs: []
invariants: [INV-1]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [15]
refined: true
hitl: false
risk: medium
---

# The grader prints held-out lines only as counts

## Description

The grade of a document review shows the held-out lines as counts, unless a person asks for them, because several reports saw held-out lines by accident.

**Files.**

- plugins/laminar/evals/grade-document.mjs

**Depends on:** 15.15. **May run beside:** Every story but 15.1 and 15.15, which change the same grader.

## Requirements

- **E15-REQ-20 — Held-out counts:** WHEN a document review is graded, the grader shall print the held-out lines as counts only, unless a person asks for them.

## Invariants & Boundaries

- Binding invariants: `INV-1`

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-20 | A grade of a case with held-out lines | Their counts and no text of them | Run by hand now; a test in story 15.23 |

Verify: Done when a grade of a case with held-out lines prints their counts and no text of them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — .workspace/reports/2026-12-25-repeated-work.md, section 3 (local, not published)
- source — docs/records/decisions.md, D524

## Notes

- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Done: `.claude/skills/run-checklist/tests/abstraction-review/document-grade-held-out.test.mjs`, `should print the held-out lines only as counts`, passes.
