---
id: 51
type: story
title: "New eval documents that no round has read"
parent: epic-test-evaluate-fix
covers: [E15-REQ-21]
okrs: []
invariants: [INV-1, INV-2]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: []
refined: true
hitl: true
risk: high
---

# New eval documents that no round has read

## Description

Fresh fictional documents, written by an author who has not seen the questions, stand with expected and forbidden lines fixed before any run. The 18 present documents served every round, so they no longer prove a question on unread text.

**Files.**

- plugins/laminar/evals/abstraction-review/: new document case folders

**Depends on:** nothing. **May run beside:** Every story.

## Requirements

- **E15-REQ-21 — Fresh eval cases:** Every new eval case shall be written fresh in an invented shop or home, and the publish check of the skill check-before-push shall pass on it before its commit is pushed.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-21 | The new documents | Lines fixed before any run, a held-out part that no tuning reads | Read |
| E15-REQ-21 | The case files | The publish check passes | Skill check-before-push |

Verify: Done when the new documents stand with lines fixed before any run and the publish check passes.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md
- architecture — .workspace/reports/2026-12-25-misses-in-real-documents.md, section 8 (local, not published)
- source — docs/records/decisions.md, D524

## Notes

- Lines name the failure and no question id (E09-REQ-72).
- The last graded runs of phase 2 report these documents apart from the 18 old ones.
- A person confirms the lines of the new documents.
- 2026-12-26: moved from phase 1, because a person confirms the lines of the 2 blind documents. Story 10.17 is the first that needs it.
- 2026-12-26: the new documents also hold lines for `PF/misplacedInnerPart`, `FF/failureToldAsSuccess`, `LI/oneRequestForEachItem` and the check on a rule in the wrong part (LD); story 10.53 needs them.
- 2026-12-26: the maintainer confirms the new lines; results on them count as provisional until then, so no story waits for the confirming.
- 2026-12-30 — Dropped: moved to epic-most-findings-of-a-document-are-right/story 7.1, by D526 (a).
