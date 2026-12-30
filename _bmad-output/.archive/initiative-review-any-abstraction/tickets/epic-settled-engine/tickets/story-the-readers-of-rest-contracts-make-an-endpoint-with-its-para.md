---
id: 27
type: story
title: "The readers of REST contracts make an endpoint with its parameters, request and responses"
parent: epic-settled-engine
covers: [E15-REQ-26]
okrs: []
invariants: [INV-7, INV-8, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [14]
refined: true
hitl: false
risk: medium
---

# The readers of REST contracts make an endpoint with its parameters, request and responses

## Description

A contract of a document gives abstractions: an endpoint named by method and path with its parameters, its request and its response of each status, a named schema as 1 abstraction, `enum` values as inner abstractions, types and bounds as limits. An endpoint carries `listedByATemplate`. An arrow, a cell or a code span with the same method and path names the same endpoint. A link is listed and not opened.

**Files.**

- plugins/laminar/skills/abstraction-review/scripts/: new readers of blocks marked `http`, `json` and `yaml`, and the place that lists what is not read

**Depends on:** 15.14. **May run beside:** 15.2 to 15.13, 15.28, 15.29.

## Requirements

- **E15-REQ-26 — REST contracts:** A script shall read a method with its path, a JSON body and an OpenAPI description as an endpoint with its parameters, request, responses and fields, shall list what it cannot read, and shall open no link (D524 p).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-8`, `INV-10`
- Must not change: No file of the code review changes (INV-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-26 | An invented method with path, a JSON body and an OpenAPI description | The model of section 16 | Run by hand at no model cost |
| Link rule | Paths that differ by host, query, parameter names, or by a prefix | 1 endpoint for the first 3, a listed pair for the prefix | Run by hand |
| Not read | Anchors, tags, a second document, a body with no endpoint | Each listed as not read, and no network access | Run by hand |

Verify: Done when an invented contract of each form gives the model of section 16 and every part that is not read is listed.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, section 16
- source — docs/records/decisions.md, D524

## Notes

- The code of the reader fixes the form of the model.
- If 1 builder cannot hold the 3 forms, the main session splits this story into HTTP with JSON and OpenAPI with YAML.
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Done: `.claude/skills/run-checklist/tests/abstraction-review/contract-readers.test.mjs` reads invented contracts in HTTP, JSON and YAML into endpoints with parameters, request and response, and lists what is not read; `node --test` on `.claude/skills/run-checklist/tests/abstraction-review` and `.claude/skills/run-checklist/tests/rules` gives 2339 pass, 0 fail.
