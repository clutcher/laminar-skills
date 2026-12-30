---
type: epic
title: "The judges are split by failure"
parent: initiative-code-review-on-the-new-engine
covers: [CAP-3]
okrs: []
invariants: [INV-3, INV-5]
sources: [docs/records/decisions.md]
companions: []
after: [epic-code-review-moves]
refined: false
risk: high
status: dropped
---

# The judges are split by failure

## Description

After the switch, the judges of the code review are split 1 after the other, so that 1 script of a failure judges its abstractions, whether they come from code, a document or a text.

## Outcome

A person can have any abstraction judged by each failure, such as a class in code and the name of a skill with its content.

## Invariants

- **INV-3 — Paid runs within limits:** Every paid run of this initiative shall follow the spending limits of `.claude/rules/session-work.md`, section 3, with its estimate stated before it and its measured cost after it.
- **INV-5 — No client words:** Every file of this initiative shall name a project only as "the project" or by its project alias, and shall hold no code of a project.

## Done when

- 1 script of a failure judges a class in code and the name of a skill.
- The cases of each old judge show no loss on its split.
- Each split can be taken back alone.

## Boundaries

- Non-goal: a split before the switch.
- Non-goal: the level of 2 per failure and the group design change here only by a ruling of its own.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/initiative-code-review-on-the-new-engine.md
- source — docs/records/decisions.md, D524
- related — _bmad-output/initiative-one-shot/tickets/epic-judge-split/epic-judge-split.md
- related — _bmad-output/backlog/story-the-new-engine-replaces-the-simplicity-judges-of-the-code-re.md

## Notes

- Parked: no story until the switch lands.
- Assumption: each split has its own estimate, because a split makes a review cost more and must show its gain.
- Open question: whether this plan or the epic judge-split of the initiative one-shot stays.
- Decision: 2026-12-28 — when the judges are split, the 3 rules by which `--from-code-run` leaves records out or keeps them as context move to the checks that need them.
- 2026-12-30 — Dropped, replaced by D526 (a): epic-judges-become-small-questions of the initiative one-shot holds the split of the judges. This epic had no story.
