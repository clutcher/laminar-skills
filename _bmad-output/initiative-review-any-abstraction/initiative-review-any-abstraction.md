---
type: initiative
title: "Review any abstraction by the simplicity rules of the book"
sources: [docs/records/decisions.md, _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/analysis-review-any-abstraction.md]
companions: [_bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
okrs: [OKR-1, OKR-2, OKR-3, OKR-4, OKR-5, OKR-6, OKR-7, OKR-8, OKR-9, OKR-10, OKR-11, OKR-12]
---

# Review any abstraction by the simplicity rules of the book

## Description

Every name is an abstraction with a boundary and internals, and the simplicity rules of the book hold for it at every scale (D426). The initiative gives the writer of a technical document, mainly an architecture document of the BMad architect, the design rules before the design starts, and reviews the finished design by the same rules. The structure of the document, its title, chapters, sections and subsections, is an abstraction tree too. The epics follow the epic map of the PRD, as the architecture refines it: the thin slice first, then the rest of the first release.

## Outcome

A technical document gets a review of its abstractions, and of its own structure, by the simplicity rules, each finding naming its section and lines; the writer gets the same rules before writing.

## OKRs

The bands are the proposal of the PRD and wait for the maintainer (OQ-13). Each key result is read on the eval documents after the verify stage, by the skill `run-eval`.

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Children |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Share of the planted failures of the eval documents that the review keeps after the verify stage | no generic review | 70% | 85% | 95% | graded eval run at the end of E01, E03 and before the release | E01, E03, E04 |
| OKR-2 | Kept findings on the forms of the eval documents that the book calls simple | no generic review | 0 | 0 | 0 | same run | E01, E03, E04 |
| OKR-3 | Kept findings that name a part, owner or body the source document does not state | about 7 of 44 in trial 2 | 0 | 0 | 0 | same run, each finding checked against its source place | E01, E02 |
| OKR-4 | Share of the stated parts of an eval document that the coverage report lists as entered, or as left out with a reason | trial 1 dropped parts with no report | 100% | 100% | 100% | coverage report of each eval run, at no model cost | E02 |
| OKR-5 | Planted failures kept on the 1 plan outside software | none | 1 kept | all kept | all kept, 0 on its simple forms | same run | E04 |
| OKR-6 | Measured cost of 1 review run, refuter and verifier included, divided by its kept findings | about $0.15 per kept finding by plan estimate, verify left out | at most $0.15 | at most $0.10 | at most $0.05 | measured cost from the transcripts of each graded run | E01, E03 |
| OKR-7 | Measured cost of 1 review of 1 architecture eval document of about the size of the trial document | $6.44 by plan estimate, verify left out | at most $6.44 | at most $4 | at most $2 | same | E01, E02, E03 |
| OKR-8 | Planted failures kept in each of 3 runs of the same eval document | not measured | kept in 2 of 3 runs | kept in 3 of 3 runs | kept in 3 of 3 runs with the same rule id and place | per-case A/B of the skill `run-eval` | E03 |
| OKR-9 | Generic judges that match Sonnet on Haiku, on held-out items they were not tuned on | 0 of the code judges | every judge has held-out items | 1 judge matches | half of the judges match | per-judge A/B on held-out items | E03 |
| OKR-10 | Kept findings of the review on 1 fictional brief written with the guide, against without it | no guide | fewer with the guide (the release gate) | at least 30% fewer | at least 50% fewer | A/B of E07 before the release | E07 |
| OKR-11 | The BMad architect calls the guide and the review at its own steps through BMad customization only, on 1 fictional brief | no hook | tried once end to end | tried on 2 templates of the architect | tried on every architecture template of the architect | spike run of E06 before the release | E05, E06 |
| OKR-12 | Share of the expected findings of the eval cases of today's method judge that the generic Prediction Failure judge finds on code-kind items | not run | measured and recorded | at least 80% | at least 95% | migration test of E01 | E01 |

## Capabilities

The epics of the PRD map E01 to E08 stand in `tickets/`: E01 epic thin-slice, E02 epic extraction-and-coverage, E03 epic generic-judges, E04 epic eval-documents, E05 epic skill-and-trigger, E06 epic bmad-hook-spike, E07 epic design-guide, E08 epic system-scale-rules.

| ID | Capability / Workstream | Owning Children | OKRs Moved |
| --- | --- | --- | --- |
| CAP-1 | Abstraction item and rule records: 1 item format and 1 rule record format | E01, E02 | OKR-3, OKR-12 |
| CAP-2 | Document extraction with coverage: 2 trees, no invented names, stated limits, coverage report | E01, E02 | OKR-3, OKR-4, OKR-7 |
| CAP-3 | Generic judges: 1 question per call, matched by needed inputs | E01, E03 | OKR-1, OKR-2, OKR-6, OKR-8, OKR-9 |
| CAP-4 | Generic refuter, verifier and report | E01, E03 | OKR-1, OKR-2, OKR-6 |
| CAP-5 | Eval documents with planted failures, simple forms and 1 plan outside software | E01, E04 | OKR-1, OKR-2, OKR-5 |
| CAP-6 | Review skill and plain interface, with its name and trigger | E05 | OKR-11 |
| CAP-7 | BMad hook through customization only | E06 | OKR-11 |
| CAP-8 | Design guide | E07 | OKR-10 |
| CAP-9 | System-scale rules of correctness and performance | E08 | OKR-1 (later) |

## Invariants

- **INV-1 — No client words:** Every file of this initiative shall name a project only as "the project" or by its project alias, because the repository is public.
- **INV-2 — No project code:** Every file of this initiative shall hold no code of a project.
- **INV-3 — No invented owner:** IF the source states no owner for a rule, THEN the extractor shall keep the rule as its own item under each place that states it (D433).
- **INV-4 — No invented names:** IF the source states no name or body for a part, THEN the extractor shall add no name and no body (D433, D292).
- **INV-5 — Failure only:** Each finding of the generic review shall name 1 cognitive failure of the book and its place (D427).
- **INV-6 — No fix in a finding:** IF a finding of the generic review holds a direction line or a design fix, THEN the review shall drop that line (D427, D431).
- **INV-7 — Book only:** Each rule record shall rest on a sentence of the book or on a recorded ruling of the book's author.
- **INV-8 — Framed by failure:** Each check shall be framed by the cognitive failure it detects.
- **INV-9 — Absence is no defect:** IF an item lacks an input that a judge declares, THEN the pipeline shall not send that item to that judge (D437).
- **INV-10 — Code review unchanged:** IF a change edits the existing code review or its judges, refuter or verifier, THEN the judge split shall own that change (D429, D436).
- **INV-11 — BMad by customization:** IF the hook needs a change of BMad, THEN the change shall stand in `_bmad/custom/` only (D435).
- **INV-12 — Paid runs within limits:** Every paid run of this initiative shall follow the spending limits of `.claude/rules/session-work.md`, section 3.

## Done when

- A set of fictional technical documents with planted cognitive failures is graded, and the review keeps the planted failures and keeps nothing on the forms the book calls simple (OKR-1, OKR-2).
- The review names no part, owner or body that the source document does not state, and its coverage report lists every stated part (OKR-3, OKR-4, INV-4).
- The measured cost per run and per kept finding is recorded against the trial numbers (OKR-6, OKR-7).
- The BMad hook is tried once on 1 fictional brief before the release (OKR-11), and the guide joins only if its A/B shows fewer findings (OKR-10).

## Boundaries

- Non-goal: the review reports the cognitive failure and never a design fix (D427).
- Non-goal: the code review and its judges stay unchanged in this initiative (D429, D436).
- Non-goal: the rules that the book limits to code stay out: Exclude Illegal States, Protect the State, hidden dependencies, tests and open construct overload.
- Non-goal: any check that no failure of the book covers, such as data migrations, contract versioning, stack, deployment, observability, cost and security standards; those stay with the rubric of the writing process (D434).
- Non-goal: the triage of each ticket; every ticket here stays `refined: false` until the party review and the triage refine it.
- Touch point: the architect workflow of BMad, through its customization only; owner: BMad.
- Touch point: the code review and its judges; owner: the judge split of the initiative one-shot.

## References

- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section Disagreements with the PRD
- analysis — _bmad-output/initiative-review-any-abstraction/analysis-review-any-abstraction.md, section 3
- source — docs/records/decisions.md, D426, D427, D428, D429, D430, D431, D432, D433, D434, D435, D436, D437
- related — _bmad-output/backlog/story-a-redo-of-the-conventions-architecture.md
- related — _bmad-output/backlog/story-forms-the-design-model-does-not-hold.md
- related — _bmad-output/backlog/story-table-and-column-names-judged-as-names.md
- related — _bmad-output/backlog/story-the-decision-judge-in-shape-mode.md
- related — _bmad-output/backlog/story-the-codebase-as-an-input-of-the-design-skill.md
- related — _bmad-output/backlog/story-a-deployable-that-reads-another-deployable-s-table.md
- related — _bmad-output/backlog/story-the-system-scale-rules-of-correctness-and-performance-in-the.md

## Notes

- Decision: 2026-12-10 — the epics follow the PRD map: the thin slice E01 first, then the full extraction E02, the remaining judges E03, the eval documents E04, the skill and its interface E05, the BMad hook spike E06, the design guide E07 and the system-scale rules E08 later. The earlier epic abstraction-model is retired, and its 2 stories moved into the thin slice.
- Decision: 2026-12-10 — the design guide joins the first release only if its A/B shows fewer findings (OKR-10); the BMad hook spike stands apart from the guide, because D435 needs the hook for the review before the release.
- Open for the party review: every decision AD-1 to AD-18 of the architecture is PROPOSED, and the 7 disagreements of the architecture with the PRD stand as notes in the stories they touch; none is decided here.
- Open question: whether OKR-12 keeps its wording, the generic judge with a call-site judge, or measures the generic judge alone as the architecture proposes (disagreement 1), for the maintainer.
- Open question: the bands of the OKRs (OQ-13), the compare of plan estimates with measured cost (OQ-14), and the candidates to cut from the first release (OQ-12), for the maintainer.
- Owed: a message with the release version to the consuming session, when a release ships the guide and the review (OQ-18); the maintainer sends it.
- Owed: after the thin slice runs, ask the session of the note above for its private design-decision cases; they may land only in the ignored project folder that the maintainer picks.
