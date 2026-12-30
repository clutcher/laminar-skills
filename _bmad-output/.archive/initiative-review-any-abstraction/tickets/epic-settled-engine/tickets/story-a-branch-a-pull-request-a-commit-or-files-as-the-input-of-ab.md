---
id: 21
type: story
title: "A branch, a pull request, a commit or files as the input of abstraction-review"
parent: epic-settled-engine
covers: [E09-REQ-86]
okrs: []
invariants: [INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [25, 26]
refined: true
hitl: false
risk: medium
---

# A branch, a pull request, a commit or files as the input of abstraction-review

## Description

A user can start abstraction-review on a branch, a pull request, a commit or files, as the code review can, beside documents and free text. The scripts of the code review already read the code, and the engine takes their run folder; this story writes the steps into the skill file and draws a clear border to the trigger of the code review. The way in also delivers what the added checks read and drops today: `textsInside` from the lines of a method body, the callers of the same file as `users`, `calls` with the line of the loop, 1 example path and the line that leaves the method from `ioPaths`, and the deciding lines and read places as `decision` with the method as `decider` (flows, section 15).

**Files.**

- plugins/laminar/skills/abstraction-review/scripts/extract/code-run/: the way in from code
- plugins/laminar/skills/abstraction-review/SKILL.md and reference.md
- plugins/laminar/evals/abstraction-review/trigger-cases.json

**Depends on:** 15.25, 15.26. **May run beside:** 15.10 to 15.20.

## Requirements

- **E09-REQ-86 — The input from code:** WHEN a user starts `abstraction-review` on a branch, a pull request, a commit or files, the review shall go from that input to its report by the steps of its skill file alone, with no change of a file of the code review (D524 h, INV-10).

## Invariants & Boundaries

- Binding invariants: `INV-10`
- Must not change: The scripts of the code review are only run and read (INV-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-86 | A branch, a pull request, a commit and files of an eval repository | Each gives abstractions and a plan by the steps of SKILL.md | Run by hand up to `plan`, at no model cost |
| E09-REQ-86, code review | The files of the code review before and after | No difference | Comparison with git, read only |
| E09-REQ-86, report | The report on code | It says what was not judged, the 2 checks of an incomplete mental model included | Read |
| E15-REQ-24 | A method with a call in a loop and a deciding line in an entry method | `calls`, `users` and `decision` with their places | Run by hand up to `plan` |

Verify: Done when a branch, a pull request, a commit and files each give a plan by the steps of SKILL.md, the trigger prompts on code are written, and no file of the code review changed.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, part 10
- source — docs/records/decisions.md, D524

## Notes

- The scripts of the code review that gather callers, I/O paths and deciding lines are only run and read (INV-10).
- The 1 paid run from a branch to the report moved to story 10.9 of phase 2, which also runs the trigger eval (E09-REQ-87).
- Open question: which words of a user start this review and which the code review. A change of the description of the code review falls under INV-10.
- 2026-12-30 — Dropped: by D524 (yy) the skill abstraction-review goes, so no input of that skill is built. The skill review takes a branch, a pull request, a commit and files, and its file `by-failure.md` holds the small questions on code.
