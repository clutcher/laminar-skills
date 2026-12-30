---
id: 18
type: story
title: "The abstraction record, the type list and the abstractions file"
parent: epic-thin-slice
covers: [E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-24, E01-REQ-25]
okrs: []
invariants: [INV-3, INV-4, INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [17]
refined: true
hitl: false
risk: medium
---

# The abstraction record, the type list and the abstractions file

## Description

Step 2 of the order of work: the form of 1 abstraction with its type, the relation list, the id rule, the span check and the abstractions file as a source, written under `scripts/abstractions/` with their tests, at no model cost.

## Requirements

- **E01-REQ-02 — Abstraction form:** Each abstractions file shall hold 2 lists, the abstractions and the relations, in version 2; each abstraction shall hold its id, name, type, boundary, contents, decision, parent, change mark, change text, partial mark, source word and source places, and no kind, no users field and no siblings field; each relation shall hold its 2 ends, its type, its evidence `stated` and its span (D503, AD-2).
- **E01-REQ-03 — Quoted text:** IF a name, boundary, contents, decision or relation span of an abstraction does not stand word for word in its cited lines, THEN the abstractions check shall refuse it with its reason.
- **E01-REQ-04 — Stable abstraction id:** WHEN 1 document is read twice, the id of each abstraction, which is its tree and its name path, shall be the same in both runs, and an empty name segment shall take `generic-abstraction` (AD-4).
- **E01-REQ-24 — Type list:** The field `type` shall take `generic-abstraction` or a scale value of the closed list of the book, a script shall set it and an agent shall never set it, and the abstractions step shall refuse an unknown type or an unknown key and name it (D503).
- **E01-REQ-25 — Abstractions file as a source:** WHEN `abstractions --abstractions` is given a hand-written abstractions file, the step shall read it as a source through the same checks, and `PartialMarks` and `StatedTextMatch` shall stand under `scripts/abstractions/`.

## Invariants & Boundaries

- Binding invariants: `INV-3`, `INV-4`, `INV-9`
- Must not change: the 2 file helpers of the code review that the engine imports read only (AD-1).
- Fixed by a ruling: the field is `type` and never kind or scale (D503); only `generic-abstraction` is in use in the first release (D503); relations stand in their own list, siblings are never stored (D493, AD-2); the id of AD-4; the span check also of `decision` and of each relation span.
- Fixed by the architecture, to slim: `AbstractionItem.mjs` to `Abstraction.mjs`, `ItemsFileForm`/`ItemsFileStop` to `AbstractionsFileForm`/`AbstractionsFileStop`, `ItemsCheck` to `AbstractionsCheck`, `ItemIds` to `AbstractionIds`; `ItemInputs` is dropped; `PartialMarks` and `StatedTextMatch` move.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-02 | The form files | Version 2 with the 2 lists, no kind, no users and no siblings | Read |
| E01-REQ-24 | A fixture file with an unknown type and one with an unknown key | Each is refused and named | Read of the tests |
| E01-REQ-03 | A fixture whose quoted name is not in its lines | The check refuses it with its reason | Read of the tests |
| E01-REQ-04 | 2 reads of 1 document | The same ids; an empty segment takes `generic-abstraction` | Read of the tests |
| E01-REQ-25 | A hand-written abstractions file | It passes the same checks as a source | Read of the tests |

Verify: Read the files and their tests against AD-2, AD-3 and AD-4; the builder runs no test (D495); story 10.1 runs them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-2, AD-3, AD-4, AD-6
- source — docs/records/decisions.md, D493, D503, D427

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 (tests), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - many old files still import items/* (FirstCommands, LaterCommands, StopClasses, DocumentItems, CodeRun*, CoverageReport, JudgeMatch, JudgePlan, PlaceChecks, ReviewResult, grade-document.mjs, check-documents.mjs)
  - CoverageReport call uses the old positional shape and heading detection by name === namePlace.heading (coverage story)
- 2026-12-30 — Open: the tests pass and the full checklist ran clean on the released content of 0.80.3, but no line records the read that the Verify line names.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read that the Verify line names.
