---
id: 6
type: story
title: "The eval documents in the architect templates with planted failures"
parent: epic-thin-slice
covers: [E01-REQ-01]
okrs: []
invariants: [INV-1, INV-2, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [17]
refined: true
hitl: false
risk: high
---

# The eval documents in the architect templates with planted failures

## Description

Fictional shop documents in the templates of the architect of BMad hold planted Prediction Failures, the forms the book calls simple and a held-out part that no tuning reads. They come first and on their own, so neither the item model nor the extractor is tuned to them (D467).

## Requirements

- **E01-REQ-01 — Eval documents:** The eval documents shall be fictional shop documents in the templates of the architect of BMad, at least 1 per template, with planted Prediction Failures, the forms the book calls simple and a held-out part that no tuning reads.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words), `INV-2` (no project code), `INV-7` (book only)
- Must not change: the eval cases of the code review under `plugins/laminar/evals/review/`; the code-style eval cases.
- The count of templates comes from `uv run _bmad/scripts/list_templates.py` with the arguments that the architecture names.
- The full set of epic eval-documents grows from these documents; this story writes only what the thin slice needs.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-01 | The list of architect templates | 1 or more document for each template | `list_templates.py` and a count |
| E01-REQ-01 | The case files | Each planted failure and each simple form with section and lines; the held-out part named | Read against the book |
| E01-REQ-01 | Each expected line | The id of a check that can raise it | Read against the check record |
| E01-REQ-01 | Each document | No project, client or real product | Read |

Verify: Read each planted failure and each simple form against the book sentence it rests on, read each expected line against the check that can raise it, and read the count of documents against the count of templates that `list_templates.py` gives. The integrity pass and the client-word check run in story 10.1 (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR25, FR26
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The thin slice E01, story 1
- source — docs/records/decisions.md, D426, D467

## Notes

- Paid runs: none; no check runs in this phase. The integrity pass of the skill `run-eval` and the check that reports a client word are story 10.1, and the graded runs are story 10.4 (D495).
- Decided by D467: the held-out part is read by the graded runs and by no tuning; the case file of each document names it. Each expected line names a check id of D492 (PF1 here, the other ids from epic E03).
- Assumption: a document for a template the book does not make a failure of, such as a plan outside software, belongs to epic eval-documents, not to this story.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Kept: 2026-12-18 — the eval documents stay as written; their expected and forbidden lines are rewritten by story 5.3 of epic E04 (D498, D501, D503 and D511).
- 2026-12-30 — Open: the documents stand and ran in release 0.80.3, but no line records the read of each planted failure, simple form and expected line against the book and its check, or of the count of documents against the templates.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read of each planted failure, simple form and expected line against the book and its check, and of the count of documents against the templates.
