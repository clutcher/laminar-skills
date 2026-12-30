---
id: 3
type: story
title: "The expected and forbidden lines of every case in the form of the smaller engine"
parent: epic-eval-documents
covers: [E04-REQ-02, E04-REQ-11, E04-REQ-12]
okrs: []
invariants: [INV-1, INV-2, INV-5, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [1, 2]
refined: true
hitl: false
risk: medium
---

# The expected and forbidden lines of every case in the form of the smaller engine

## Description

The documents of the first pass stay; their `expected.md`, `held-out.md` and `README.md` are rewritten so each line names the check id, the type, the abstraction name, the section and the lines, with no item kind, no WM1 or CF1 line and no verify stage.

## Requirements

- **E04-REQ-02 — Each failure of the judges:** The eval documents shall hold a planted failure for each check of the first release, PF1, UP1, IM1 and IM2, and its expected line shall name the check id (D492, D503).
- **E04-REQ-11 — Line form:** Each expected and forbidden line shall name the check id, the type, the abstraction name, the section and the lines, and no item kind; once the abstractions file of its document is frozen, it shall name the abstraction id of that file (AD-24).
- **E04-REQ-12 — No dropped check in the cases:** The case folders, their `README.md`, `expected.md` and `held-out.md` shall hold no line, check or stage of WM1, CF1, the refuter or the verifier.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-5`, `INV-7`
- Must not change: the text of the eval documents and the planted failures, which stay as written (stories 5.1 and 5.2).
- Fixed by a ruling: the checks are PF1, UP1, IM1 and IM2 (D503); the lines read the raw results, so a fail result is the finding the line is graded on (D501).
- Fixed by the architecture, to slim: `evals/abstraction-review/*/expected.md`, `held-out.md` and `README.md`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-11 | A case folder | Each line names the check id, type, name, section and lines and no kind | Read |
| E04-REQ-12 | The case folders | No line, check or stage of WM1, CF1, the refuter or the verifier stands | Read and search of the files |

Verify: Read each case folder against the table Agents, workflows, skills and evals; the builder runs no eval or integrity pass (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-eval-documents/epic-eval-documents.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-24
- source — docs/records/decisions.md, D467, D501, D503

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 11b63276.
- Run owed in phase 2: story 10.1 (integrity pass) and story 10.17, by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - check-documents item kinds (7.28)
  - vocabulary rows expected, forbidden, case line, invented name, judge case file, held-out read
  - README mixes in the 5.7 frozen-file section, committed with the lines
- Open question: UP1 has no reachable planted failure: security E3 document:/architecture-and-data-flows, decision-record H-E2 document:/consequences and H-F3 document:/confirmation have no children in the frozen list, because a design part stated under a heading sits in design:/ with no parent, so requires size(children)>=1 is false. Does a design part stated in a section become a child of that heading? The IM2 forbidden line production-readiness H-F3 is also never sent (1 writer in the frozen list).
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.11 of epic step-engine replaces the expected and forbidden lines. The text above stays as the record of what was written.
- Dropped: 2026-12-30 — D519 and D520 replaced the expected and forbidden lines; story 13.11 of epic step-engine holds the work.
