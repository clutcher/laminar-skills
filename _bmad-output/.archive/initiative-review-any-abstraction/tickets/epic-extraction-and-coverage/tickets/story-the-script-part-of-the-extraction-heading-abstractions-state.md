---
id: 5
type: story
title: "The script part of the extraction: heading abstractions, stated parts, spans and relations"
parent: epic-extraction-and-coverage
covers: [E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-17, E02-REQ-18, E02-REQ-22]
okrs: []
invariants: [INV-3, INV-4, INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: ["7.18"]
refined: true
hitl: false
risk: high
---

# The script part of the extraction: heading abstractions, stated parts, spans and relations

## Description

Step 9 of the order of work, the script half: the outline that writes the document root, 1 abstraction per heading with its contents, the stated parts and the batches, and the abstractions script that keeps a span only where its text stands in its lines, sets the type, builds ids and children and resolves each relation end by name.

## Requirements

- **E02-REQ-01 — Part forms:** The outline script shall list each heading, list item, table row, fenced block and paragraph as a stated part with its lines, write 1 abstraction per heading with its contents, and cut the batches by a constant that phase 2 measures.
- **E02-REQ-02 — Where a part enters:** Each stated part shall enter the design tree or the document tree as an abstraction of the type `generic-abstraction`, or stand in the coverage report as left out with a reason.
- **E02-REQ-03 — Schema in a document:** WHEN a document writes a schema in a table or a fenced block, the extractor shall return its named tables and columns as spans, and each shall become an abstraction of the type `generic-abstraction` where its name stands in its lines (D503).
- **E02-REQ-04 — Limits:** The abstractions file shall keep each limit that the source states for an abstraction, standing word for word in its cited lines.
- **E02-REQ-05 — Quoted names for every form:** IF a span of any part form does not stand word for word in its cited lines, ignoring case and markdown marks, THEN the abstractions script shall drop it with its reason.
- **E02-REQ-17 — Type and ids by script:** The abstractions script shall set the type and build the ids and the children of each kept span, resolve each relation end by name, and list each name it cannot resolve; an agent shall never return an id, a type or a word of its own (AD-5).
- **E02-REQ-18 — Coverage reads abstractions:** A stated part shall count as entered only where a kept abstraction cites its lines, and the plan shall refuse to run before `coverage.md` and `coverage.json` exist.
- **E02-REQ-22 — Unresolved relation end:** IF a relation end does not resolve to exactly 1 abstraction by its name, THEN the abstractions script shall drop the relation and list it with its reason.

## Invariants & Boundaries

- Binding invariants: `INV-3`, `INV-4`, `INV-9`
- Must not change: the shape mode of the code review.
- Fixed by a ruling: a script decides every fact it can check and an agent only reads meaning (D498, AD-5); no table row or bold lead alone mints a named part; every document abstraction is of the type `generic-abstraction` (D503); the coverage is derived by script (D501).
- Fixed by the architecture, to slim: `DocumentOutline` and `OutlineStep`; `DocumentItems` and `DocumentItemsStep` to `DocumentAbstractions` and `DocumentAbstractionsStep`; `extract/items-file/ItemsFileStep` to `extract/abstractions-file/AbstractionsFileStep`; kept: `StatedParts`, `RequestText`, `CoverageReport` and `DocumentExtractStop`, with the coverage reading abstractions and relations; the batch size is a constant that phase 2 measures.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01 | A fixture document of every part form | The outline lists each stated part with its lines and 1 abstraction per heading | Read of the tests |
| E02-REQ-05 | A span whose text is not in its lines | It is dropped with its reason | Read of the tests |
| E02-REQ-17 | A relation whose end names no abstraction | It is listed as unresolved and dropped | Read of the tests |
| E02-REQ-18 | The plan before the coverage files exist | It refuses to run | Read of the tests |

Verify: Read the scripts and tests against AD-5 and the section The extraction split; the builder runs no test (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-and-coverage/epic-extraction-and-coverage.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-2, AD-4, AD-5
- source — docs/records/decisions.md, D427, D498, D501, D503

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 (tests) and story 10.14 (extraction measure of the script part), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - cli FirstCommands, LaterCommands, SaveCommands and WorkflowArgs still import DocumentItemsStep, items/ and ITEMS_FILE (6.4)
  - render ReviewResult and ReportText read old coverage fields (7.27)
  - code-run old form (7.29); tests document-grade, unnamed-part-failure-plan and documentCaseFixture
  - grade-document and check-documents old forms (7.28)
  - extractor body and workflow must return the new form (3.6)
- Decision: 2026-12-24 — D523 replaced the extractor agent that this story wrote; epic extraction-by-scripts (stories 14.1, 14.4 and 14.9) holds the work, and this story stays as the record.
- Dropped: 2026-12-30 — D523 replaced the extraction that this story wrote with readers and small questions; epic extraction-by-scripts holds the work.
