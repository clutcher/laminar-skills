---
id: 2
type: story
title: "The host-rule check of a skill name at no model cost"
parent: epic-skill-and-trigger
covers: [E05-REQ-11]
okrs: []
invariants: [INV-1]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [1]
refined: true
hitl: false
risk: low
---

# The host-rule check of a skill name at no model cost

## Description

A check at no model cost tests a skill name against the host rules: the folder name, lowercase, hyphens and length.

## Requirements

- **E05-REQ-11 — Host-rule script:** A script at no model cost shall test a skill name against the host rules of the folder name, lowercase, hyphens and length, and shall report each broken rule.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words)
- Must not change: the existing check `frontmatter` of the checklist; the script adds no second report of the same defect.
- The script holds no decision of the design: it is a new check or a function that the check `frontmatter` calls, and it reports no defect twice; this is a form of the script, not a ruling of the architecture.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-11 | A valid name | No rule reported | Unit test |
| E05-REQ-11 | A name with a capital, a double hyphen and a length over the limit | Each broken rule reported | Negative unit test |
| E05-REQ-11 | The settings file | The limits read from `hostSpec` | Read |

Verify: Read the unit tests of the script and read that the valid name has a written test that passes it and each broken rule has a written test that reports it. The builder runs no test (D495); story 10.1 runs them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-skill-and-trigger/epic-skill-and-trigger.md, section Requirements
- source — docs/records/decisions.md, D426, D432

## Notes

- Paid runs: none; the run of the checklist on the real name is story 10.1 (D495).
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Kept: 2026-12-18 — the host-rule check of the skill name stays as written.
- 2026-12-30 — Done: `.claude/skills/run-checklist/tests/rules/skillNameRules.test.mjs` holds a test that passes a valid name and a test for each broken rule (folder, pattern, length); it passes.
