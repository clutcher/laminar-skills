---
id: 1
type: story
title: "The BMad hook text for the first place of the guide and the review"
parent: epic-bmad-hook-spike
covers: [E06-REQ-01, E06-REQ-02, E06-REQ-03, E06-REQ-04, E06-REQ-05, E06-REQ-06, E06-REQ-07, E06-REQ-08, E06-REQ-09]
okrs: []
invariants: [INV-1, INV-2, INV-11]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: ["6.5"]
refined: true
hitl: false
risk: medium
---

# The BMad hook text for the first place of the guide and the review

## Description

The guide is read before an architecture document is written, and the review runs on the finished document after it closes, through entries in the customization folder of the project only. Phase 1 writes the text of the review entry for the first place and the text of the guide entry into `reference.md`; it tries no place.

## Requirements

- **E06-REQ-01 — Text to paste:** The `reference.md` of the review skill shall hold the text of the review entry for the first place, the `[workflow] on_complete` of `bmad-facilitate` in `_bmad/custom/bmad-facilitate.toml`.
- **E06-REQ-02 — Condition:** The text of the review entry shall say that it applies only where the `agents` field of the template lists `bmad-agent-architect`, so no list of template ids falls out of step with a new version of BMad (D493, AD-15).
- **E06-REQ-02 — Existing on_complete:** The `reference.md` shall say that `on_complete` is 1 value that an override replaces, so where the project already has an `on_complete`, the 2 go into an array with the project's own first (D493, AD-15).
- **E06-REQ-03 — Run and reopen:** The text of the review entry shall say to run the skill `abstraction-review` on the closed document and then reopen the document to fix each finding or record a reason.
- **E06-REQ-04 — Path of the findings:** The text of the review entry shall name the path of the findings file, so the architect finds it.
- **E06-REQ-05 — Guide entry:** The `reference.md` shall hold the text of the guide entry, the `[agent] persistent_facts` of the architect, that says to read the skill `abstraction-guide` before a document is written or updated.
- **E06-REQ-06 — No guide, no entry:** WHERE the guide does not ship in the first release, the `reference.md` shall mark the guide entry as not shipped.
- **E06-REQ-07 — Plugin ships no BMad file:** The plugin shall ship no file of BMad, and the text shall change no file of BMad outside `_bmad/custom/`.
- **E06-REQ-08 — No file in phase 1:** The builder shall add no file under `_bmad/custom/` of this repository in phase 1; D432 allows scoped trial entries only for the hook trial of story 10.10, removed by the commit that records the result.
- **E06-REQ-09 — Other places later:** The texts for the second and the third place shall stand unwritten in phase 1, and phase 2 writes them only where the first place fails its trial.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words), `INV-2` (no project code), `INV-11` (BMad by customization)
- Must not change: every file of BMad, and the `SKILL.md` of story 6.3, which this story only extends in `reference.md`.
- Fixed by a ruling: the hook is entries in the customization folder of the project only (D432); the 2 skill names (D432).
- Fixed by a ruling (D493, AD-15): the words of the condition, the run and the reopen step stand in the architecture as the text to paste, with the findings file found in the run folder that the first command of the review printed. The builder copies that text into `reference.md` and decides none of it; a word that records nothing in the document, such as "tell the user why", sends the writer to the decided-findings file of D465.
- Not chosen by AD-15: `[workflow] finalize_reviewers` of `bmad-facilitate`, a template that extends each architecture template, and a change of an installed BMad file.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E06-REQ-01, E06-REQ-02 | The `reference.md` | The review entry for the first place with its condition | Read against AD-15 |
| E06-REQ-03, E06-REQ-04 | The review entry text | The run, the reopen and the findings path | Read |
| E06-REQ-05, E06-REQ-06 | The guide entry text | The persistent fact, and the mark where the guide does not ship | Read |
| E06-REQ-07, E06-REQ-08 | The tracked files | No BMad file changed and no file added under `_bmad/custom/` | Read the list of changed files |

Verify: Read the entry texts in `reference.md` against AD-15 and read the list of changed files for any path under `_bmad/`.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-bmad-hook-spike/epic-bmad-hook-spike.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR23
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-15
- source — docs/records/decisions.md, D432, D467, D495

## Notes

- Paid runs: none; the trial of the 3 places and the cost of 1 hooked run are story 10.10 (D495).
- Decided by D432 and D493 (AD-15, OQ-3): 2 entries in `_bmad/custom/` of the project that uses BMad, the review through `[workflow] on_complete` of `bmad-facilitate` first, then `persistent_facts` of the architect, then a menu item, tried in that order in the trial; phase 1 writes only the text of the first.
- D432 allows scoped trial entries under this repository's own `_bmad/custom/` for the hook trial only; that gates story 10.10, and this story adds none.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Kept: 2026-12-18 — the hook text stays as written (AD-15); `reference.md` is rewritten by story 6.5, which keeps this text.
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.9 of epic step-engine replaces the commands that the hook text and `reference.md` name. The text above stays as the record of what was written.
- 2026-12-30 — done. Verify: the 2 entry texts stand in `plugins/laminar/skills/review/by-failure-reference.md`, section on the review entry and the guide entry, and hold the condition, the path of `findings.json`, the array rule and the guide fact of AD-15, with the commands of the merged skill `review` (D519); `_bmad/custom/` holds no hook entry and no BMad file changed for it.
