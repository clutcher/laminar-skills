---
id: 2
type: story
title: "The Rule line in the heading script"
parent: epic-rulings-of-the-write-phase
covers: [E12-REQ-03]
okrs: []
invariants: [INV-3, INV-4]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [1]
refined: true
hitl: false
risk: medium
---

# The Rule line in the heading script

## Description

The line `Rule:` under a heading states the decision of that heading. A script reads it, so the decision stands on the same abstraction on every run. Kind of work: script code (builder A).

## Requirements

- **E12-REQ-03 — Decision on the heading:** WHEN a list item or a paragraph between a heading and its first subheading starts with the label `Rule:`, markdown marks ignored, the script shall set its text after the label as the decision of the heading abstraction, with its line.
- **E12-REQ-03 — Entered:** The script shall count that line as entered in the coverage report.
- **E12-REQ-03 — Not listed:** The script shall leave the line out of the stated parts of the extractor batch and keep it in the numbered lines.
- **E12-REQ-03 — No double:** IF the extractor returns a rule whose decision is that line, THEN the script shall keep no abstraction for it.
- **E12-REQ-03 — Other rules:** IF a rule line has another label, such as a named rule with a bold lead, THEN the script shall leave it to the extractor.
- **E12-REQ-03 — Second line:** IF 1 heading holds a second `Rule:` line, THEN the script shall set the first as its decision and leave the second to the extractor.

## Invariants & Boundaries

- Binding invariants: `INV-3`, `INV-4`
- Not covered: the words of the extractor body (12.8) and of the abstraction model (12.7).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| Decision on the heading | Given `- **Rule:** A cart holds at most 20 lines.` under a heading | Then the heading abstraction holds that decision, and IM1 can reach it | Unit test |
| No double | Given an extractor return with the same rule | Then 1 decision, on the heading | Unit test |
| Entered | Given the same document | Then the coverage report enters the line under the heading | Unit test |
| Other rules | Given a `Card rule:` line | Then the heading has no decision from the script | Unit test |

Verify: Read the scripts and their tests against each row; the tests are written and not run (D495), and story 10.1 runs them.

## Notes

- Ruling on a nested item: only a paragraph or a list item of the first list level sets the decision on the heading. A `Rule:` item nested under another list item stays with the extractor, because the source states it for that item, and the heading as its owner would be invented.
- Files: under `scripts/extract/document/` of the skill, `DocumentOutline.mjs`, `ExtractedAbstractions.mjs` or `DocumentAbstractions.mjs`; tests `document-outline.test.mjs` and `document-abstractions.test.mjs`.
- The eval tables already put the decision of a `Rule:` line on the heading (`plugins/laminar/evals/abstraction-review/README.md`, section on the expected abstractions), so no eval line changes.
- 2026-12-30 — stays open: the read of the scripts and their tests against each row has no record. The tests pass.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read of the scripts and their tests against each row.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-rulings-of-the-write-phase/epic-rulings-of-the-write-phase.md, section Requirements
- source — docs/records/decisions.md, D516, D495
- 2026-12-23 — written in phase 1 for the rulings of D516 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (`document-outline.test.mjs` and `document-abstractions.test.mjs`), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- After the critical review, where the build differs from the text above (epic, section Notes on the critical review):
  - A `Rule:` item with nested items sets no decision and stays with the extractor, because its first line is only a part of the rule.
  - In a quoted list the rule ends before the next list marker, and the rest stays a stated part of the extractor.
  - A returned rule that doubles the `Rule:` line gives the heading its other stated fields, its inner abstractions and its relations.
- Decision: 2026-12-24 — D523 removes the extractor agent, so the parts of this story on the extractor body, its batch or its return hold only as history (story 14.9). The rules that scripts hold, such as the `Rule:` line and the heading that a name matches, stay.
