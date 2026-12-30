---
type: epic
title: "The BMad hook spike"
parent: initiative-review-any-abstraction
covers: [CAP-7]
okrs: []
invariants: [INV-1, INV-2, INV-11]
sources: [docs/records/decisions.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
refined: true
status: done
---

# The BMad hook spike

## Description

E06 of the PRD. The BMad architect calls the guide and the review at its own steps through BMad customization only (D432). Phase 1 of the plan (D495) writes only the version for the first place of AD-15, as text to paste in `reference.md` of the review skill, and the trial of all 3 places stands in the phase-2 epic E09.

## Outcome

The text of the hook for the first place stands written, so that a project that uses BMad can paste it into its own `_bmad/custom/`, and no file of BMad changes.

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

## Story Coverage Matrix

| Story | Slice | Requirements Covered | Binding Invariants |
| --- | --- | --- | --- |
| **8.1** | The BMad hook text for the first place | E06-REQ-01 to E06-REQ-09 | INV-1, INV-2, INV-11 |

## Done when

- The `reference.md` holds the text of the review entry for the first place and the text of the guide entry, each read against AD-15.
- No file of BMad outside `_bmad/custom/` changes, and no file under `_bmad/custom/` of this repository is added before its ruling (INV-11).
- The trial of the 3 places, the cost of 1 hooked run and the measure of the hook are not part of this epic; they stand in epic E09, story 10.10 (D495).

## Boundaries

- Non-goal: a change of BMad outside its customization (D432).
- Non-goal: the guide itself (epic E07) and the trial of any place.
- Touch point: the BMad architect workflow and its customization; owner: BMad.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices, E06
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-15
- source — docs/records/decisions.md, D432, D495

## Notes

- Decision: 2026-12-17 — the spike needs trying, so phase 1 writes only the text for the first place and phase 2 tries all 3 places (D495).
- Decision: 2026-12-17 — D493 rules the words of the condition, the array rule for an existing `on_complete` and the text of both entries (AD-15), and the architecture holds the text to paste; the builder decides none of them.
- Decision: 2026-12-17 — D432 rules that, for the hook trial only, this repository adds scoped entries under its own `_bmad/custom/` with the skill that customizes BMad, only on the branch of the write phase, and the commit that records the result removes them; keeping a hook for this repository needs its own ruling, and each hooked run waits for the go of the maintainer. This gates story 10.10, not this epic.
- Decision: 2026-12-18 — the smaller engine (D498, D501, D503 and D508 to D511) leaves the hook text unchanged (AD-15): story 8.1 stays as written, its `after` is repointed from the dropped story 6.3 to story 6.5, and the guide entry ships because the guide ships in the first release (D501), so E06-REQ-06 holds vacuously.
- Decision: 2026-12-24 — D519 and D520: the hook text changes only its commands (story 13.9). A requirement marked as replaced holds only as the record of what phase 1 wrote first.
- Decision: 2026-12-30 — closed: story 8.1 is done and each line of Done when holds; the text stands in `by-failure-reference.md`, the reference of the review by failure since the 2 reviews became 1 skill. The retrospective is owed before an archive.
