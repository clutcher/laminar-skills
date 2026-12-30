---
id: 5
type: story
title: "The skill files: SKILL.md, reference.md and abstraction-model.md"
parent: epic-skill-and-trigger
covers: [E05-REQ-01, E05-REQ-02, E05-REQ-06, E05-REQ-07, E05-REQ-15, E05-REQ-16]
okrs: []
invariants: [INV-5, INV-6, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [4, "7.18", "7.26"]
refined: true
hitl: false
risk: medium
---

# The skill files: SKILL.md, reference.md and abstraction-model.md

## Description

Step 10 of the order of work, the texts: `SKILL.md`, `reference.md` and `abstraction-model.md` are rewritten for the 7 commands, with no verify step, the form of AD-2 and the piece table, the findings file contract and the hook text that epic E06 wrote.

## Requirements

- **E05-REQ-01 — Skill folder:** The skill `abstraction-review` shall stand under `plugins/laminar/skills/abstraction-review/` with a `SKILL.md`, a `reference.md` and an `abstraction-model.md`, and its name shall equal its folder.
- **E05-REQ-02 — Plain steps:** The `SKILL.md` shall name each step as a plain action first, with a construct of 1 host only in parentheses, and shall name no verify step.
- **E05-REQ-06 — Findings file contract:** The `reference.md` shall describe the findings file, keyed by check id and abstraction id with a version field, and its fields shall hold no direction or fix.
- **E05-REQ-07 — Compatibility:** The `compatibility` field of the `SKILL.md` shall name the Workflow tool that the workflows need.
- **E05-REQ-15 — Abstraction model file:** The file `abstraction-model.md` shall describe the form of AD-2 and the piece table, replacing `item-model.md`.
- **E05-REQ-16 — Reference text:** The `reference.md` shall hold the 7 commands, the findings file, the hook text of epic E06 and the guide entry as shipped, with no verify step.

## Invariants & Boundaries

- Binding invariants: `INV-5`, `INV-6`, `INV-10`
- Must not change: the name and description of story 6.1 and the hook text of story 8.1, which stay as written.
- Fixed by a ruling: each action is named in plain words first (prose rules, section 11); the compatibility field names the Workflow tool (NFR5).
- Fixed by the architecture, to slim: `SKILL.md`, `reference.md`, `item-model.md` to `abstraction-model.md`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-16 | `reference.md` | It holds the 7 commands, the findings file, the hook text and the shipped guide entry, and no verify step | Read |
| E05-REQ-15 | `abstraction-model.md` | It describes the form of AD-2 and the piece table; `item-model.md` stands no more | Read |
| E05-REQ-02 | `SKILL.md` | Each step is a plain action first and none names the verify stage | Read |

Verify: Read the 3 files against AD-2, AD-14 and AD-15; the builder runs no trigger eval or checklist (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-skill-and-trigger/epic-skill-and-trigger.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-2, AD-14, AD-15
- source — docs/records/decisions.md, D465, D474, D501

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 (checklist) and story 10.9 (trigger eval), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - remaining word 'item': the decided scope value DecidedScope.ITEM needs a code rename later
  - 7.29 adds sentences for the 4th source form
  - vocabulary rows: results step, evidence slot, span check, stated text, change mark, pass and fail result, abstraction path, abstraction id, checks not asked, id prefix and --under, messageByCallId, quoted place, missing; stale rows decided finding, narrows line, left out by a narrowing, judge return, workflow args, call id, shown places, design and document tree, coverage report and status, extractor, batch file, decision index, stage, findings file against review result
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.9 of epic step-engine replaces the skill files. The text above stays as the record of what was written.
- 2026-12-30 — Dropped: by D524 (yy) the skill abstraction-review goes, so its skill files are replaced by those of the skill review.
