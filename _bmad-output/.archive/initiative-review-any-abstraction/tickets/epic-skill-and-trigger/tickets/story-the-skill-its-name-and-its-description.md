---
id: 1
type: story
title: "The skill, its name and its description"
parent: epic-skill-and-trigger
covers: [E05-REQ-08, E05-REQ-09, E05-REQ-10]
okrs: []
invariants: [INV-1]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [5]
refined: true
hitl: false
risk: low
---

# The skill, its name and its description

## Description

The review skill has its name and its description, and the cases of its trigger eval stand written: prompts such as "review this architecture document" that should start it and prompts that should not. The description is drafted during the thin slice and finished here.

## Requirements

- **E05-REQ-08 — Description:** The description of the skill shall say what the skill does and when to use it, in the words of the prompts of a writer of a technical document.
- **E05-REQ-09 — Name and frontmatter:** The name of the skill shall follow the host rules, and the frontmatter shall parse with a strict YAML parser.
- **E05-REQ-10 — Trigger cases:** The trigger eval shall hold written should-start prompts and should-not-start prompts, such as "review this architecture document".

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words)
- Must not change: the description of the code review skill.
- Fixed by a ruling: the review is `abstraction-review` and the guide is `abstraction-guide` (D432); `plan check` is a retired word.
- Left to the builder: the wording of the description, inside the host limit of 1024 characters (`.claude/rules/prose.md`, section 11).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-08 | The description | What it does and when, in the words of a writer's prompt | Read |
| E05-REQ-09 | The frontmatter | A name equal to the folder, a description under the limit | Read against the host rules |
| E05-REQ-10 | The case file | Should-start and should-not-start prompts, each with its reason | Read |

Verify: Read the description against the prompts of the case file, and read that each should-start prompt names a thing the skill does and each should-not-start prompt names a thing it does not do.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-skill-and-trigger/epic-skill-and-trigger.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, CAP-6
- source — docs/records/decisions.md, D426, D432

## Notes

- Paid runs: none; the trigger eval run is story 10.9 (D495).
- Decided by D510 (OQ-12): the trigger eval stays in the first release; the cases are written here and the run is story 10.9.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Kept: 2026-12-18 — the skill name and description stay as written; the body of `SKILL.md` is rewritten by story 6.5.
- 2026-12-30 — Dropped: by D524 (yy) the skill abstraction-review goes, so its name, description and trigger cases are replaced by those of the skill review.
