---
id: 9
type: story
title: "The generic refuter and verifier"
parent: epic-thin-slice
covers: [E01-REQ-12]
okrs: []
invariants: [INV-5, INV-6, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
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
- **E01-REQ-12 — Check id label:** The refute file and the verify file shall carry the label `Check:` with the failure and the id in brackets, such as `Check: Prediction Failure (PF1)`, and WHEN the file holds the failure alone, the refuter and the verifier shall still rule on the possible finding (D493, D501, AD-10).
- **E01-REQ-12 — Fix in a claim:** IF the claim of a possible finding proposes a fix, THEN the verifier shall lower or reject it.
- **E01-REQ-12 — Models:** The refuter shall run on Sonnet and the verifier on Opus, each set by its agent file.
- **E01-REQ-12 — Shared sentences:** WHEN a sentence is shared word for word with a code body, the ruled sentences of the checklist shall name it, and a drift shall be reported.
- **E01-REQ-12 — Code bodies unchanged:** The code refuter and the code verifier shall stay unchanged.

## Invariants & Boundaries

- Binding invariants: `INV-5` (failure only), `INV-6` (no fix in a finding), `INV-10` (code review unchanged)
- Must not change: the code bodies; `ruled-sentences.md` only names them.
- Fixed by a ruling: the method and the generic bodies (D501), the verifier on Opus and the lowering of a fix (D427, D501), the model set by the plan (D498).
- Fixed by a ruling: the sentences that both pairs share, including the sentences that name `Check:`, stand word for word in both and in the ruled sentences of the checklist, which reports a difference (D493, AD-10); the headings and shared blocks take the generic form of D492. The builder builds on the architecture and decides none of them.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-12 | The 2 body files | The method sentences, the Sonnet and Opus models, the lowering of a fix | Read against AD-10 |
| E01-REQ-12 | A verify file with no check id | The body says to rule anyway | Read |
| E01-REQ-12 | The ruled sentences file | Each shared sentence named for both pairs | Read |

Verify: Read the 2 bodies against AD-10 and the code bodies, and read that each shared sentence stands in the ruled sentences file. The builder runs no fake run and no check (D495); the fake run and the check `ruled-sentences` are story 10.1, and the graded runs that try the lowering of a fix are story 10.4.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR17, FR18
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-10, AD-12, AD-18
- source — docs/records/decisions.md, D135, D427, D431, D501

## Notes

- Paid runs: none; the wording-test record of each body by `.claude/rules/agent-bodies.md`, section 14, is story 10.3 (D495).
- Decided by D510: the share of the verifier in the cost of a run shows on its own line of the cost compare in the graded runs of story 10.4 (about 13% by the estimate).
- Settled by D501: the sentences that both pairs share stand in the ruled sentences of the checklist, which reports the drift of 2 pairs.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — void: the engine has no refuter and no verifier (D501); story 7.25 removes their files.
