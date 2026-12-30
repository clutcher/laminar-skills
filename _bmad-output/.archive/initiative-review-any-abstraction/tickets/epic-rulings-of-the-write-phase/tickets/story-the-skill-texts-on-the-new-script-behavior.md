---
id: 7
type: story
title: "The skill texts on the new script behavior"
parent: epic-rulings-of-the-write-phase
covers: [E12-REQ-01, E12-REQ-03, E12-REQ-06, E12-REQ-07]
okrs: []
invariants: [INV-3]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [1, 2, 4, 5]
refined: true
hitl: false
risk: low
---

# The skill texts on the new script behavior

## Description

The abstraction model and the reference state the old tree, the old home of a rule, the old report and a silent skip. Kind of work: shipped prose (builder B).

## Requirements

- **E12-REQ-01 — Model tree:** `abstraction-model.md` shall state that a design abstraction with no stated owner is an inner abstraction of the abstraction of its heading, so the 2 trees are linked and its id stays.
- **E12-REQ-03 — Model rule:** `abstraction-model.md` shall state that the script sets the decision of a `Rule:` line on the heading abstraction.
- **E12-REQ-06 — Report:** `reference.md` shall name the line of the report on what blocks.
- **E12-REQ-07 — Skips:** `reference.md` shall state that the coverage files list what the code-run way in skipped.

## Invariants & Boundaries

- Binding invariants: `INV-3`
- Not covered: `SKILL.md`, the guide and every agent body.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| Model | Given the sentence that the top abstractions of the design tree have no enclosing abstraction | Then it holds only where no heading stands above | Read |
| Reference | Given the report and code-run sections | Then each states what the script writes | Read |

Verify: Read each text against the scripts of 12.1, 12.2, 12.4 and 12.5; no test is written for prose, and the checklist runs in story 10.1.

## Notes

- Files: `plugins/laminar/skills/abstraction-review/abstraction-model.md` and `reference.md`.
- The 4 terms of an abstraction are written whole (`.claude/rules/prose.md`).
- 2026-12-30 — stays open: the read of the skill texts against the scripts has no record.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read of the skill texts against the scripts.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-rulings-of-the-write-phase/epic-rulings-of-the-write-phase.md, section Requirements
- source — docs/records/decisions.md, D516, D495
- 2026-12-23 — written in phase 1 for the rulings of D516 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (the checklist), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Where the build differs from the text above: `SKILL.md` changed too, against the line Not covered, because its sentence on `--under` now says that a design abstraction keeps an id of its own, which the user takes from `abstractions.json` and adds.
- D517 (a) replaces the id-only limit of `--under` that the line above describes; story 12.11 writes it.
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.9 of epic step-engine replaces the skill texts on the commands. The text above stays as the record of what was written.
- Decision: 2026-12-25 — by D522: no finding of any check blocks and none carries a severity, so E12-REQ-06 is void. `reference.md` names no line on what blocks.
