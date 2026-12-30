---
id: 8
type: story
title: "The engine moves from abstraction-review into review"
parent: epic-code-review-moves
covers: []
invariants: [INV-1, INV-2, INV-4]
after: [13]
refined: false
hitl: false
risk: high
---

# The engine moves from abstraction-review into review

## Description

The engine that both reviews share stands in the skill `review`, because the skill `review` may never import the skill `abstraction-review`. The move comes before the code review runs on the engine.

## Requirements

- **REQ-01 — Check files:** WHEN the engine moves, the shipped check files and `Run.mjs` shall move into the skill `review` with their folders as they are, `analyse-abstractions/<quality>/<failure>/<marker>.mjs` (D524 (yy)).
- **REQ-02 — Model of an abstraction:** WHEN the engine moves, `abstraction-model.md` shall move with it into the skill `review`.

The other requirements are not refined yet.

Verify: Done when the skill `review` imports nothing from `abstraction-review`, and a comparison at no model cost shows equal messages and reports of both reviews.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md
- source — docs/records/decisions.md, D524 (yy)

## Notes

- Decision: 2026-12-28 — a draft, not refined. It stands between stories 7 and 2 of this epic.
- Decision: 2026-12-28 — this story moves the shipped check files, before story 2 adds its first check, because `review` may never import `abstraction-review`.
- Decision: 2026-12-28 — how the skill `abstraction-review` finds the moved check files is settled in *Step 15* of section 9 of the architecture: by `SHIPPED_CHECKS_FOLDER` of the engine, which names the folder in `review`. That section also lists what moves, what stays and the proof.
- Dropped: 2026-12-28 — the pass is 1 pass in 6 packages (D524 (zz)). Replaced by story 14 of this epic, which hold the requirements that still hold.
