---
id: 3
type: story
title: "The rules of form as script checks"
parent: epic-rulings-of-the-write-phase
covers: [E12-REQ-08]
okrs: []
invariants: [INV-3, INV-4]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [2]
refined: true
hitl: false
risk: high
---

# The rules of form as script checks

## Description

The extractor body carries rules of form that a script can hold. Most are checked already: a stated text word for word, 1 ref per abstraction, the closed lists of tree and change mark, a change mark with its line, and `partial` only on a modified abstraction. This story adds the 2 that no script holds. Kind of work: script code (builder A).

## Requirements

- **E12-REQ-08 — Heading returned:** IF the extractor returns an abstraction whose name is the text of a heading on that heading line, THEN the script shall keep no second abstraction for it, and its inner abstractions and relations shall go to the heading abstraction.
- **E12-REQ-08 — Heading keeps what is stated:** The heading abstraction shall keep its id, tree, name and internals, and shall take from the returned abstraction each stated field that it does not hold itself: source word, visible part of the abstraction, decision, change mark with its line, `partial`, limits and places. IF a field of both differs, THEN the heading shall keep its own.
- **E12-REQ-08 — Owner named:** IF a design rule names an enclosing abstraction that no cited line of the rule names, THEN the script shall drop that enclosing abstraction and list the failed lookup.
- **E12-REQ-08 — Checked already:** The builder shall list in the story record each other rule of form of the body with the script check that holds it, so story 12.8 removes only what a script holds or what the schema of the workflow holds.

## Invariants & Boundaries

- Binding invariants: `INV-3`, `INV-4`
- Not covered: rules that need reading, such as which line states an abstraction, which table is a schema, and whether a sentence states a relation. No check asks a relation sentence to name both ends, because a stated relation often says "the service".

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| Heading returned | Given a return that names the heading `Payments` on its line | Then the tree holds 1 `Payments`, the heading | Unit test |
| Heading keeps what is stated | Given a return that names the heading `Payments` with a visible part and a change mark | Then the heading `Payments` holds both, and its own internals | Unit test |
| Owner named | Given a rule with the enclosing abstraction `Cart` and lines that never say cart | Then the rule has no such owner, and the failed lookup is listed | Unit test |
| Owner kept | Given a rule whose line names its owner | Then the owner stays | Unit test |

Verify: Read the checks and their tests against each row; the tests are written and not run (D495), and story 10.1 runs them.

## Notes

- Files: under `scripts/extract/document/` of the skill, `ExtractedAbstractions.mjs` and `ExtractedAbstractionTree.mjs`; test `document-abstractions.test.mjs`.
- A rule that loses its owner takes the heading of its section by story 12.1.
- The owner rule already stands in `abstraction-model.md`: a rule is an inner abstraction of a design abstraction only where its cited lines name it.
- 2026-12-30 — stays open: the read of the checks and their tests against each row, after D523 removed the extractor return has no record. The tests pass.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read of the checks and their tests against each row.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-rulings-of-the-write-phase/epic-rulings-of-the-write-phase.md, section Requirements
- source — docs/records/decisions.md, D516, D495
- 2026-12-23 — written in phase 1 for the rulings of D516 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (`document-abstractions.test.mjs`), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- After the critical review, where the build differs from the text above (epic, section Notes on the critical review):
  - An extracted abstraction with no decision and no stated owner, whose name is the name of exactly 1 heading, is that heading, whichever line the extractor cites, not only the heading line (E12-REQ-08 Heading returned).
  - A name on a heading line that is the first part of the heading before a dash, a colon or a bracket, such as `AD-1`, is that heading too.
  - A returned abstraction that is a heading loses a stated owner, and the script lists the failed lookup.
  - The owner of a rule also stays where a cited line names the heading that the owner resolved to.
- Checked already, each rule of form with what holds it:
  - a stated text word for word: `AbstractionsCheck`, and `RelationEnds` for the names of the ends.
  - an abstraction has a name: the check on an empty name in `ExtractedAbstractions`.
  - the closed lists of tree, change mark and relation, `limits` as a list and the 3 lists of the answer: the schema of the workflow, and the script checks on the 3 closed lists.
  - 1 `ref` per abstraction: the script stops the step on a double one, so the body keeps this rule.
  - a change mark with its line: `AbstractionsCheck`.
  - `partial` only on a modified abstraction: `ExtractedAbstractions` and `AbstractionsCheck`.
  - each stated part is covered or left out with a reason: `CoverageReport`.
- Decision: 2026-12-24 — D523 removes the extractor agent, so the parts of this story on the extractor body, its batch or its return hold only as history (story 14.9). The rules that scripts hold, such as the `Rule:` line and the heading that a name matches, stay.
