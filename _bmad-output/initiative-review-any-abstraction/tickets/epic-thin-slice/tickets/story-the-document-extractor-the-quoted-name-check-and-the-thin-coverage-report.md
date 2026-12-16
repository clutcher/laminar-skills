---
id: 7
type: story
title: "The document extractor, the quoted-name check and the thin coverage report"
parent: epic-thin-slice
covers: [E01-REQ-15, E01-REQ-16]
okrs: [OKR-3]
invariants: [INV-3, INV-4]
context: [_bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [1, 5, 12]
refined: true
hitl: false
risk: high
---

# The document extractor, the quoted-name check and the thin coverage report

## Description

A script outlines the markdown document, 1 extractor agent reads each batch of sections, and a script drops every name, boundary, limit or user that does not stand word for word in its cited lines. A coverage report derived by script lists every stated part before any judge runs.

## Requirements

- **E01-REQ-15 — Outline:** The outline script shall write the document tree and the list of stated parts with their lines, and cut the sections into batches.
- **E01-REQ-15 — Batch:** The extract workflow shall start 1 extractor agent for each batch.
- **E01-REQ-15 — Quoted names:** IF a name, boundary, limit or user does not stand word for word in its cited lines, THEN the items script shall drop it with its reason.
- **E01-REQ-15 — No owner:** IF the source states no owner for a rule, THEN the extractor shall keep the rule as its own item under each section that states it.
- **E01-REQ-16 — Entered by script:** The coverage script shall mark a stated part as entered only where a kept item cites its lines.
- **E01-REQ-16 — Statuses:** The coverage report shall list each stated part as entered, left out with a reason, left out with no reason, or dropped by the quoted-name check.
- **E01-REQ-16 — Silent lookup:** IF a lookup finds nothing, THEN the coverage report shall list it.
- **E01-REQ-16 — Before judges:** The plan shall refuse to run before the coverage report exists.
- **E01-REQ-16 — No finding:** The coverage report shall report no absence as a finding.

## Invariants & Boundaries

- Binding invariants: `INV-3` (no invented owner), `INV-4` (no invented names)
- Must not change: the extractors of the code review.
- Fixed by a ruling: the coverage by script (D471) and the rule with no owner (D469).
- Left to the builder (PROPOSED): the outline form, the batch limit and the form of the extractor returns inside AD-5; the builder writes the chosen forms into this story, never into the decisions record (D476).
- Out of scope: the full part forms, the change marks and the conventions of E02.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-15 | A markdown document | An outline with stated parts and batches | Unit test |
| E01-REQ-15 | A returned name not in its lines | Dropped with its reason | Negative unit test |
| E01-REQ-15 | A rule with no owner | Its own item under each section that states it | Unit test |
| E01-REQ-16 | A returned list of items | Each stated part with its status | Unit test |
| E01-REQ-16 | A fake run of the extract workflow | Passes | Fake run |

Verify: Run the unit tests of the outline, the check and the coverage and the fake run, and read the coverage report of each eval document from hand-made returns.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR5, FR6, FR8, INV-3, INV-4, NFR7
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-3, AD-4, AD-5, AD-21, section The document extractor and the coverage report
- source — docs/records/decisions.md, D292, D426, D433, D469, D471

## Notes

- Paid runs, each under the spending limits of the person who runs the session (INV-12): the wording-test record or A/B of the extractor body by `.claude/rules/agent-bodies.md`, section 14, and the development reruns of the extractor on single eval documents, about $0.50 a document by the cost model.
- Settled by D471: the thin coverage report stands in E01; E02 keeps the change marks, the conventions and the full part forms.
- This story absorbs the earlier story of the thin coverage report, which is dropped.
