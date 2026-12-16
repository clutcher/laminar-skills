---
id: 9
type: story
title: "The generic refuter and verifier"
parent: epic-thin-slice
covers: [E01-REQ-12]
okrs: [OKR-1, OKR-2]
invariants: [INV-5, INV-6, INV-10]
context: [_bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [5, 13]
refined: true
hitl: false
risk: high
---

# The generic refuter and verifier

## Description

A new refuter on Sonnet and a new verifier on Opus keep the method of the code ones, read a place of any source, and take the check id as an optional label. The code refuter and verifier stay unchanged.

## Requirements

- **E01-REQ-12 — Method kept:** The refuter and the verifier shall keep the method of the code ones: the claim as a test, the line that decides, the limiting clause and a defect outside its abstraction.
- **E01-REQ-12 — Any source:** The refuter and the verifier shall read a place that is a source path, a heading and a line range.
- **E01-REQ-12 — Check id label:** WHEN the refute file or the verify file holds no check id, the refuter and the verifier shall still rule on the possible finding.
- **E01-REQ-12 — Fix in a claim:** IF the claim of a possible finding proposes a fix, THEN the verifier shall lower or reject it.
- **E01-REQ-12 — Models:** The refuter shall run on Sonnet and the verifier on Opus, each set by its agent file.
- **E01-REQ-12 — Shared sentences:** WHEN a sentence is shared word for word with a code body, the ruled sentences of the checklist shall name it, and a drift shall be reported.
- **E01-REQ-12 — Code bodies unchanged:** The code refuter and the code verifier shall stay unchanged.

## Invariants & Boundaries

- Binding invariants: `INV-5` (failure only), `INV-6` (no fix in a finding), `INV-10` (code review unchanged)
- Must not change: the code bodies; `ruled-sentences.md` only names them.
- Fixed by a ruling: the method and the generic bodies (D436), the verifier on Opus and the lowering of a fix (D471), the model set by the plan (D470).
- Left to the builder (PROPOSED): which sentences go into the ruled sentences for both pairs, and the generic form of headings and shared blocks (D466).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-12 | A fake run of the workflows | Passes | Fake run |
| E01-REQ-12 | A claim that proposes a fix | Lowered or rejected | Fake run on fixture files, then the graded runs |
| E01-REQ-12 | A verify file with no check id | A ruling is returned | Fake run |
| E01-REQ-12 | A drift of a shared sentence | The check `ruled-sentences` reports it | Checklist |

Verify: Run the fake run of the workflows and the checklist, and read that both pass.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR17, FR18
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-10, AD-12, AD-18
- source — docs/records/decisions.md, D135, D427, D431, D436, D471

## Notes

- Paid runs, each under the spending limits of the person who runs the session (INV-12): the wording-test record or A/B that the body of the refuter and the body of the verifier each need by `.claude/rules/agent-bodies.md`, section 14.
- Open question: the share of the verifier in the cost of a run is measured in the graded runs (about 13% by the estimate) and the maintainer reads it after.
- Settled by D475: the sentences that both pairs share stand in the ruled sentences of the checklist, which reports the drift of 2 pairs.
