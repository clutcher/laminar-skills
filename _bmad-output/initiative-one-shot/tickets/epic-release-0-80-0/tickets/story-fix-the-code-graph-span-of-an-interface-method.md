---
id: 4
type: story
title: "Fix the code-graph span of an interface method"
parent: epic-release-0-80-0
after: []
refined: true
hitl: false
risk: low
---

# Fix the code-graph span of an interface method

## Description

The span of an interface method in `code-graph.json` reaches 1 line past its declaration, so a closing brace and a blank line are shown. Fix the extract script under `plugins/laminar/skills/review/scripts/`.

## Requirements

- **REQ-01 — Span:** the extract script shall end the span of an interface method on the last line of its declaration.
- **REQ-02 — Test:** a script test shall hold the exact span of an interface method.
- **REQ-03 — Same output:** WHEN the merge and the render run again on stored run folders, the output shall differ only in the span.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.
- Must not change: the span of a class method or of a method with a body.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | An interface with 1 method declaration followed by a closing brace and a blank line | The span covers only the declaration lines | Script test |
| REQ-03 | The merge and the render on stored run folders, before and after | Only spans of interface methods differ | Same-output gate |

Verify: A script test holds the exact span, and the merge and the render on stored run folders differ only in the span.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D351

## Notes

- Triage hint (the Analyst's proposal, priority medium; not a decision): drop, because ready and small, but no cause of a kept finding.
- Outcome, 2026-12-11: a method with no body now ends at the end of its own declaration, in every language (Java with a trailing comment, Kotlin, Scala, Swift, CRLF).
- A multi-line expression body as the last member now ends on its real end.
- Evidence of the Verify line: 7 script tests pin the spans; the merge and the render on 2 stored one-shot runs differ only in the spans of such methods. Methods that get no tag at all stand in backlog story 127.
