---
id: 6
type: story
title: "The eval documents in the architect templates with planted failures"
parent: epic-thin-slice
covers: [E01-REQ-01]
okrs: [OKR-1, OKR-2, OKR-3]
invariants: [INV-1, INV-2, INV-7]
context: [_bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [11]
refined: true
hitl: false
risk: high
---

# The eval documents in the architect templates with planted failures

## Description

Fictional shop documents in the templates of the architect of BMad hold planted Prediction Failures, the forms the book calls simple and a held-out part that no tuning reads. They come first and on their own, so neither the item model nor the extractor is tuned to them (D467).

## Requirements

- **E01-REQ-01 — One per template:** The eval document set shall hold at least 1 fictional shop document for each architecture template of the architect of BMad.
- **E01-REQ-01 — Planted failures:** Each document shall hold planted Prediction Failures, each with its section, its lines and an expected line.
- **E01-REQ-01 — Simple forms:** Each document shall hold forms that the book calls simple, each with its section, its lines and a forbidden line.
- **E01-REQ-01 — Held-out part:** Each case file shall name the held-out part of its document that no tuning reads.
- **E01-REQ-01 — Live lines:** IF an expected line names a failure that no check of the first release can raise, THEN the integrity pass shall report it.
- **E01-REQ-01 — Fictional:** IF a document names a project, a client or a real product, THEN the checks of the checklist shall report it.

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
| E01-REQ-01 | The integrity pass of the skill run-eval | Passes at no model cost | `run-eval` integrity pass |

Verify: Run the integrity pass of the skill `run-eval` on the new cases at $0 and read that it passes, then read each planted failure against the book sentence it rests on.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR25, FR26
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The thin slice E01, story 1
- source — docs/records/decisions.md, D426, D428, D467

## Notes

- Paid runs: none; the integrity pass costs $0.
- Open question: the held-out part is read by the graded runs of the epic and by no tuning (D467); the builder names it per document.
- Assumption: a document for a template the book does not make a failure of, such as a plan outside software, belongs to epic eval-documents, not to this story.
