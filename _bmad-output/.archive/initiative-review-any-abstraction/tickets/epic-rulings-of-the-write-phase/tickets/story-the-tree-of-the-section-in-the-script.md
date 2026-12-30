---
id: 1
type: story
title: "The tree of the section in the script"
parent: epic-rulings-of-the-write-phase
covers: [E12-REQ-01]
okrs: []
invariants: [INV-3, INV-4]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: high
---

# The tree of the section in the script

## Description

A design abstraction that no line gives an enclosing abstraction stands at the top of the design tree today, so a heading holds none of what its section states and check UP1 never reaches it. The script makes it an inner abstraction of the abstraction of its heading. Kind of work: script code (builder A).

## Requirements

- **E12-REQ-01 — Under the heading:** WHEN a document states a design abstraction with no enclosing abstraction and its name line stands under a heading, the script shall set the abstraction of the nearest heading above that line as its enclosing abstraction.
- **E12-REQ-01 — Inner list:** The script shall list the abstraction among the inner abstractions of that heading abstraction, in the order of the source.
- **E12-REQ-01 — Title:** The script shall treat a title heading as a heading.
- **E12-REQ-01 — No heading:** IF no named heading stands above the line, THEN the script shall leave the abstraction with no enclosing abstraction.
- **E12-REQ-01 — Stated owner:** IF the lines state an enclosing abstraction that the tree holds, THEN the script shall keep it.
- **E12-REQ-01 — Fallback:** IF the stated enclosing abstraction is not found or closes a cycle, THEN the script shall list the failed lookup as today and apply the heading.
- **E12-REQ-01 — Stable id:** The script shall keep the tree `design` and the id of each design abstraction as they are built today.
- **E12-REQ-01 — One join:** IF 2 batches state 1 design abstraction with no stated owner under 2 headings, THEN the script shall keep 1 abstraction, under the heading of its first name line.

## Invariants & Boundaries

- Binding invariants: `INV-3`, `INV-4`
- Must not change: abstractions files that a person wrote, the code-run way in, and the ids.
- Not covered: the expected tables and case files (12.6), the texts (12.7), and a narrowing `under` a document id prefix, which matches ids and so still leaves out no design abstraction.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| Under the heading | Given a list item under the heading `Data` that names a table and no owner | Then the enclosing abstraction of the table is the abstraction of `Data`, which lists it | Unit test |
| Stated owner | Given a column whose lines name its table | Then the table stays its enclosing abstraction | Unit test |
| No heading | Given text from the request with no heading | Then the abstraction has none | Unit test |
| One join | Given the same name in 2 batches under 2 headings | Then 1 abstraction, under the first | Unit test |
| Reach | Given a heading whose section states 2 abstractions | Then the sent pieces of the heading hold both as inner abstractions, and each of the 2 holds the heading as enclosing abstraction | Unit test |

Verify: Read the script and its tests against each row; the tests are written and not run (D495), and story 10.1 runs them.

## Notes

- Files: under `plugins/laminar/skills/abstraction-review/scripts/extract/document/`, `ExtractedAbstractionTree.mjs` and `DocumentAbstractions.mjs`; tests in `.claude/skills/run-checklist/tests/abstraction-review/`, `document-abstractions.test.mjs`, `documentExtractFixture.mjs` and `sent-pieces.test.mjs`.
- Read before the change: `buildIdsByKeyMap` gives an id only to an abstraction it reaches from the top of its own tree, and the join of 2 batches groups by the enclosing abstraction, so the heading applies after both.
- Check the readers of `enclosingAbstractionId` for a link from the design tree to the document tree: `scripts/plan/SentPieces.mjs`, `MessageText.mjs`, `scripts/render/AbstractionPaths.mjs`. A change there belongs to this story.
- Assumption: the link crosses the 2 trees and the id does not change. The other reading moves the abstraction into the document tree with a new id, which changes the ids of the eval lines.
- Effect for phase 2: PF1 now reads the heading name as the enclosing abstraction of these abstractions, and UP1 makes more judge calls.
- 2026-12-30 — stays open: the read of the script and its tests against each row has no record. The tests pass.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read of the script and its tests against each row.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-rulings-of-the-write-phase/epic-rulings-of-the-write-phase.md, section Requirements
- source — docs/records/decisions.md, D516, D495
- 2026-12-23 — written in phase 1 for the rulings of D516 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (`document-abstractions.test.mjs`, `sent-pieces.test.mjs`, `coverage-report.test.mjs`, `abstraction-ids.test.mjs` and `abstractions-file-form.test.mjs`), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- After the critical review, where the build differs from the text above (epic, section Notes on the critical review):
  - A rule whose stated owner is not found as an abstraction of the design tree stands in the document tree under the heading of its section, so it does not keep the tree `design` (E12-REQ-01 Stable id).
  - A stated owner is searched in the design tree first, then taken as the heading whose line names it, or as the only heading with that name; where 2 or more headings have it, the lookup fails and the nearest heading applies.
  - 2 abstractions of 1 name with no stated owner under different headings stay 2 where each states a visible part of the abstraction or internals of the abstraction; they join only where 1 of them states neither (E12-REQ-01 One join).
  - The abstractions of a file stand in the order of the line of their name, and a heading comes first on a tie.
  - A relation end whose name fits a heading and 1 design abstraction ends at the design abstraction.
  - An underscore inside a name becomes a hyphen in the id.
  - An abstractions file with an unknown id, a 1-sided link or a cycle is refused, also one that a person wrote.
