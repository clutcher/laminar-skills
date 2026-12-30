---
id: 8
type: story
title: "A thin coverage report before any judge runs"
parent: epic-thin-slice
after: []
refined: false
hitl: false
---

# A thin coverage report before any judge runs

## Description

The report lists every stated part of the document as entered, left out with a reason, left out with no reason, or dropped by the quoted-name check, and lists each lookup that found nothing. The plan step refuses to run before the report exists.

## Requirements

Verify: Done when the report of each of the 3 fictional documents lists every stated part with its status, and no absence is reported as a finding.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR8, NFR7
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-5
- source — docs/records/decisions.md, D426

## Notes

- Settled by D501: the PRD put the coverage report in E02, and the architecture moved a thin form into E01 so that OKR-3 and OKR-4 are not read on a run that hides its drops; E02 keeps the change marks, the conventions and the full part forms.
- Dropped: 2026-12-16 — the architecture builds the thin coverage report derived by script with the document extractor in one story (7.7), because the report reads the quoted-name check and the outline.
