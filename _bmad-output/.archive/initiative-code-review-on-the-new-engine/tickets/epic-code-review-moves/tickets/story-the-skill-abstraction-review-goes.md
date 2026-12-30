---
id: 9
type: story
title: "The skill abstraction-review goes"
parent: epic-code-review-moves
covers: []
invariants: []
after: [12]
refined: false
hitl: true
risk: medium
---

# The skill abstraction-review goes

## Description

After the pass is joined and before the review by laminar, the skill `abstraction-review` leaves the plugin, so no later step reads code that is about to go.

## Requirements

- **REQ-01 — Gate:** IF the check of story 12 of this epic has a point with no passed proof, THEN this story shall not start.
- **REQ-02 — Last word:** IF the user has not said that the skill goes, THEN this story shall not start.

Verify: Done when the user said the last word, and on a yes the plugin holds no skill `abstraction-review` and its checklist is clean.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md
- source — docs/records/decisions.md, D524 (zz)

## Notes

- Decision: 2026-12-28 — a draft, not refined.
- Decision: 2026-12-28 — the check that the code review can do all of it is story 12 of this epic, and this story starts only after it (D524 (yy)).
- Open question: does the skill `abstraction-review` go? The last word of the user is open, and the story does not start without it.
- 2026-12-29: closed. Last word: the yes of the maintainer, D524 (aaa). `plugins/laminar/skills/` holds no `abstraction-review`; its former name leads to the review by failure of the skill `review`.
- 2026-12-29: closed. Checklist: the full checklist on 0256c2a2 is clean: `check.mjs --all` 0 defects, fake run 81 PASS and 0 FAIL, tests 7,744 pass, 0 fail, 3 skipped.
- 2026-12-29: the open question of this story is settled by D524 (aaa).
