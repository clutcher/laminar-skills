---
id: 8
type: story
title: "The short extractor body"
parent: epic-rulings-of-the-write-phase
covers: [E12-REQ-03, E12-REQ-08]
okrs: []
invariants: [INV-4, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [2, 3]
refined: true
hitl: false
risk: high
---

# The short extractor body

## Description

The extractor body holds about 1,100 words and runs on Haiku at low effort, while the 4 judge bodies hold about 500. It is trimmed before the first paid extraction, and the trimmed body of 639 words is accepted (D517 c). Kind of work: agent body (builder B, on Opus as shipped prose).

## Requirements

- **E12-REQ-08 — Length:** The extractor body shall hold at most 639 words (D517 c).
- **E12-REQ-08 — Only what a script holds:** The body shall leave out only rules of form that a script check or the schema of the workflow holds, by the list of story 12.3.
- **E12-REQ-08 — Reading kept:** The body shall keep every rule that needs reading, such as what an abstraction is, who owns a rule, how a schema reads and when a sentence states a relation.
- **E12-REQ-03 — Rule line:** The body shall state that a `Rule:` line under a heading is read by the script and is no abstraction of the extractor.

## Invariants & Boundaries

- Binding invariants: `INV-4`, `INV-7`
- Not covered: the model, the effort, the tools and the output schema of the extractor, and every judge body.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| Length | Given the body without its frontmatter | Then at most 639 words | `wc -w` |
| Removed rules | Given each sentence removed | Then a script check or the schema holds it, or the builder names it for review | Read of the diff beside the list of 12.3 |

Verify: Read the diff of the body against each row; no wording test runs here (D495).

## Notes

- File: `plugins/laminar/agents/abstraction-review/extractor.md`.
- No test is new for a body. Where a script or test quotes a sentence of the body, the builder reports it.
- Wording proof owed in phase 2: no measured baseline exists, because the extractor has never run (D495), so the trim owes no A/B against the old body. The trimmed body gets its first wording-test record in story 10.3 and its extraction measure in story 10.15.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-rulings-of-the-write-phase/epic-rulings-of-the-write-phase.md, section Requirements
- source — docs/records/decisions.md, D516, D495
- 2026-12-23 — written in phase 1 for the rulings of D516 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (the checklist), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- After the critical review, where the build differs from the text above: the answer section of the judge body of IM2 also changed, so a declared shared contract gives an empty list of writers, against the line Not covered and the epic's non-goal on judge bodies.
- Owed:
  - the wording-test record (story 10.3) and the extraction measure (story 10.15).
- Decision: 2026-12-24 — the body of 639 words by `wc -w` without its frontmatter is accepted in place of the about 500 of D516 (g) (D517 c). The first extractions measure it (story 10.15), and it is cut again only where they show a miss that the length explains.
- Decision: 2026-12-24 — D523 removes the extractor agent, so the parts of this story on the extractor body, its batch or its return hold only as history (story 14.9). The rules that scripts hold, such as the `Rule:` line and the heading that a name matches, stay.
- Dropped: 2026-12-24 — story 14.9 of epic extraction-by-scripts replaces the whole result of this story (D523), so nothing of it is left to review.
