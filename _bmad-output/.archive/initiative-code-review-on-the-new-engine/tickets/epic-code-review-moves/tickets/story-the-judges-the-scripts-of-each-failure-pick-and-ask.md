---
id: 17
type: story
title: "The judges: the scripts of each failure pick and ask"
parent: epic-code-review-moves
covers: [E02-REQ-03]
invariants: [INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [14]
refined: false
hitl: false
risk: high
---

# The judges: the scripts of each failure pick and ask

## Description

Package D of section 9, *The packages*. It owns `analyse-abstractions/`, `review/judges/`, the filters and the cost plan.

## Requirements

- **REQ-01 — 1 script per failure:** Each failure shall have 1 entry script, `analyse-abstractions/<quality>/<failure>/<marker>.mjs` of the skill `review`, with its helpers beside it, and a failure with no folder shall get its own.
- **REQ-02 — Present judges only:** The code review shall ask only its present judges, the step of a judge that answers several failures shall stand once, and an equal message shall be 1 call.
- **REQ-03 — Picking:** The script of each failure shall pick its abstractions, and the loops that reach an I/O call shall be 1 enrichment about each end method, written 1 time.
- **REQ-04 — Equal messages:** Each message to a judge or a screen shall equal the stored one, apart from the known differences of section 9.
- **REQ-90 — No old words back:** The package shall add no reading of the new form back into the old words, no old path beside a new one and no option that chooses between them.
- **REQ-91 — Own proof:** The package shall be shown to work by its own tests and the sample, with no review by laminar, no full comparison and no paid run.

Verify: Done when from the sample each message is equal.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, section 9
- source — docs/records/decisions.md, D524 (zz)

## Notes

- Decision: 2026-12-28 — a draft, not refined. The work is 1 pass on its own branch (D524 (zz)).
- From story 2.2. Its first task is the risk of section 9: a judge whose message waits for the screen.
- 2026-12-29: built and joined on the branch `write/new-engine`, tip 20b5060b and 1 fixup, and not on the main local branch yet.
- 2026-12-30: done. Each message equal: the row `messages` is green, 21,740 of 21,740, and 287 of 287 on the sample. The proof command ran on 2,133 stored runs (the run log of the builder, local, not published). The pass is on public `main` with release 0.80.3 (https://github.com/clutcher/laminar-skills/pull/16, commit 0de7df05 and the commits after it).
