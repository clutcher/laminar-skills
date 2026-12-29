---
id: 19
type: story
title: "Around the pass: the design scripts, the texts, the graders and the proof command"
parent: epic-code-review-moves
covers: [E02-REQ-03]
invariants: [INV-2, INV-4]
context: [_bmad-output/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [14]
refined: false
hitl: false
risk: high
---

# Around the pass: the design scripts, the texts, the graders and the proof command

## Description

Package F of section 9, *The packages*. It owns the 7 scripts of the skill `design`, the texts of both skills and their references, the graders, the fake run and the command of the proof.

## Requirements

- **REQ-01 — Skill `design`:** The 7 scripts of `design` shall read the new form, and its shape check shall give equal messages.
- **REQ-02 — Unchanged code:** A shape run shall recognise unchanged code by the judge file, each file that it names and the ids of the checks, and WHERE the comparison cannot tell, the code shall count as changed.
- **REQ-03 — Readers of the form:** The graders, `write-union-review.mjs` and the texts of both skills shall follow the new files.
- **REQ-04 — Deleted tests:** Each behavior that a deleted test names shall have a place in another test or a written reason.
- **REQ-05 — Proof command:** `prove-code-review.mjs` shall run every row of the proof of section 9 at no model cost, fail on a difference with no name there, and be red on 1 planted fault for each row.
- **REQ-90 — No old words back:** The package shall add no reading of the new form back into the old words, no old path beside a new one and no option that chooses between them.
- **REQ-91 — Own proof:** The package shall be shown to work by its own tests and the sample, with no review by laminar, no full comparison and no paid run.

Verify: Done when the command is red on 1 planted fault for each row, and each case of the deleted tests has a place or a reason.

## References

- parent — _bmad-output/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md
- architecture — _bmad-output/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, section 9
- source — docs/records/decisions.md, D524 (zz)

## Notes

- Decision: 2026-12-28 — a draft, not refined. The work is 1 pass on its own branch (D524 (zz)).
- From stories 2.2 and 2.7.
- 2026-12-29: built and joined on the branch `write/new-engine`, tip 20b5060b and 1 fixup, and not on the main local branch yet.
