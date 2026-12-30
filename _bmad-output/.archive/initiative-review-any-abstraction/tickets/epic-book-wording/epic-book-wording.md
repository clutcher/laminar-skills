---
type: epic
title: "The book words of the abstraction model everywhere"
parent: initiative-review-any-abstraction
covers: [CAP-1, CAP-2, CAP-3, CAP-4, CAP-5, CAP-8]
okrs: []
invariants: [INV-1, INV-12]
sources: [docs/records/decisions.md, _bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md]
refined: true
risk: high
status: done
---

# The book words of the abstraction model everywhere

## Description

Every file of the plugin and of the maintainer setup names the structure of an abstraction with 4 terms (D512): enclosing abstraction (now parent), inner abstraction (now child), visible part of the abstraction (now the field `boundary`) and internals of the abstraction (now the field `contents`). In prose, labels and agent bodies each term is written whole. In the structure of an abstraction the keys are `visiblePart` and `internals`, and a relation names its other end. Everything in software is an abstraction, folders included; a word of a language or tool stays. Part stays the verdict against detail, named part is retired, and siblings are the other inner abstractions of the enclosing abstraction. All of it is written in phase 1.

## Outcome

A reader and a judge meet 1 word for each thing, as the book names it, and a rules check keeps it so.

## Invariants

- **INV-1 — No client words:** Every file of this epic shall name a project only as "the project" or by its project alias.
- **INV-12 — Paid runs within limits:** Every paid run shall follow the spending limits of `.claude/rules/session-work.md`, section 3.

## Requirements

- **E11-REQ-01 — Vocabulary:** The vocabulary shall hold 1 row for each of the terms enclosing abstraction, inner abstraction, visible part of the abstraction and internals of the abstraction, and shall retire the tree words and the fields that they replace.
- **E11-REQ-02 — Whole-word mode:** IF a term of the 4 stands not written whole in a path in scope, THEN the check `words` shall report a defect.
- **E11-REQ-03 — Scope widens:** WHEN a story of this epic renames files, the story shall add their paths to the scope of the check.
- **E11-REQ-04 — Engine names:** The scripts and workflows of the review of any abstraction shall use `enclosingAbstractionId`, `innerAbstractionIds`, `visiblePart`, `internals`, `enclosingAbstraction`, `innerAbstractions` and `evidence.innerAbstractions[].id`, in abstractions file version 3.
- **E11-REQ-05 — Engine texts:** The judge bodies, the extractor, the guide, the abstraction model and the reference shall write each term whole.
- **E11-REQ-06 — Eval files and readers:** The expected tables, the eval README and the readers of `run-eval` shall use the new column, keys and version.
- **E11-REQ-07 — Phase 2 stories:** The open phase 2 stories shall name the new words and version 3.
- **E11-REQ-08 — Code review tree:** The abstraction tree of the code review and its readers shall use the new words.
- **E11-REQ-09 — Folder model:** The shape model and the design model shall list the members of a folder as `innerAbstractions`, with a release note.
- **E11-REQ-10 — Maintainer files:** The maintainer rules and skills shall write each term whole.
- **E11-REQ-11 — Code review bodies:** The code review bodies shall write each term whole, with no change of what they decide.
- **E11-REQ-12 — Full reach:** The check `words` shall be a defect over the whole plugin and maintainer setup.
- **E11-REQ-13 — Relations of a related decision:** The code review shall name the relation `otherInnerAbstraction` or `nestedTypeOfTheSameName` where it named the relation `sibling`, with no change in which decisions relate to which results (D513).

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | The vocabulary rows of the 4 terms and the whole-word mode of the words check | [E11-REQ-01, E11-REQ-02, E11-REQ-03] | [INV-1] | [] |
| **S2** | The scripts, keys, pieces, CEL names, labels and answer keys of the review of any abstraction | [E11-REQ-04, E11-REQ-03] | [INV-1] | [] |
| **S3** | The judge bodies, extractor, guide, abstraction model and reference of the review of any abstraction in the 4 terms | [E11-REQ-05, E11-REQ-03] | [INV-1] | [] |
| **S4** | The expected-abstractions tables, the eval README and the run-eval reader and grade in the new words | [E11-REQ-06, E11-REQ-03] | [INV-1] | [] |
| **S5** | The open phase 2 stories in the new words and abstractions file version 3 | [E11-REQ-07] | [INV-1] | [] |
| **S6** | The abstraction tree of the code review in the new words | [E11-REQ-08, E11-REQ-03] | [INV-1] | [] |
| **S7** | The folder model of the design skill in the new words, with its release note | [E11-REQ-09, E11-REQ-03] | [INV-1] | [] |
| **S8** | The maintainer rules and skills in the 4 terms | [E11-REQ-10, E11-REQ-03] | [INV-1] | [] |
| **S9** | The wording of the code review judge bodies in the 4 terms | [E11-REQ-11, E11-REQ-03] | [INV-1] | [] |
| **S10** | The words check as a defect over every renamed scope | [E11-REQ-12] | [INV-1] | [] |
| **S11** | The relation sibling of a related decision as 2 relations | [E11-REQ-13, E11-REQ-03] | [INV-1] | [] |

## Done when

- Every story of this epic is written and passes its reviews, the maintainer's included, before phase 2 starts.
- In phase 2, the checklist runs clean with the class `bare-whole-word` over the whole scope (story 10.1).
- In phase 2, each changed code review body has its wording-test record (story 10.20).

## Boundaries

- Non-goal: no change of what any check or judge decides.
- Non-goal: done stories and the decisions record keep their words.
- Non-goal: no paid run in this epic (D495).
- Touch point: the wording tests of the code review bodies; owner: epic-test-evaluate-fix.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md, section Capabilities
- source — docs/records/decisions.md, D512
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md

## Notes

- Decision: 2026-12-23 — sliced from D512 as 1 epic of 10 stories in the order of its ruling; where the reviews of John and Winston differ from D512, D512 holds: the labels are written whole (`Visible part of the abstraction:`, `Internals of the abstraction:`), the folder model is renamed, and siblings have no word of their own.
- Decision: 2026-12-23 — stories 2 and 3 are both landed before any run, because the scripts refuse the old pieces that the judge files send until story 3.
- Assumption: D512 changes words of the code review, which the non-goal and INV-10 of the initiative (D474) do not hold back, because they cover the move of the code review and D512 is later.
- Decision: 2026-12-23 — story 11.3 rewrites the architecture and the PRD of this initiative in the 4 terms of D512, because builders read them as the source.
- Decision: 2026-12-23 — the epic holds no `after` on another epic, because the files it renames are written and their stories are in review.
- Decision: 2026-12-23 — the maintainer approved all 10 stories of this epic; each is refined and ready for development.
- Decision: 2026-12-23 — story 11.11 is added for D513, after story 11.10; the maintainer approved it, and it is refined and ready for development. The `after` of epic test-evaluate-fix on this epic already makes story 10.1 wait for it.
- Decision: 2026-12-24 — D519 and D520: the engine files that stories 11.2 and 11.3 renamed are partly replaced by epic step-engine; E11-REQ-04 and E11-REQ-05 hold for the new files. A requirement marked as replaced holds only as the record of what phase 1 wrote first.
- 2026-12-30 — closed by D526 (b): released with 0.80.3, which is its proof. The last 4 open tickets are done with a note on the record that falls away, and the goal of clean results on documents stands in epic most-findings-of-a-document-are-right.
