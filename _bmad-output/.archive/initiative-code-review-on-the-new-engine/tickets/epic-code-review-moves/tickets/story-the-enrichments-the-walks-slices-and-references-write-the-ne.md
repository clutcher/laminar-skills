---
id: 16
type: story
title: "The enrichments: the walks, slices and references write the new form"
parent: epic-code-review-moves
covers: [E02-REQ-01, E02-REQ-03]
invariants: [INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [14]
refined: false
hitl: false
risk: high
---

# The enrichments: the walks, slices and references write the new form

## Description

Package C of section 9, *The packages*. It owns `walks/`, `slices/` and `references/`.

## Requirements

- **REQ-01 — Enrichments:** Each prepared input about 1 or several abstractions shall be an enrichment about records, with only the words that a reader uses or that say a limit, and each key that leaves shall be listed by name.
- **REQ-02 — Empty places:** Each enrichment shall tell apart: nobody looked or the finds were thrown away; looked for in full and nothing found; only the patch searched; and something left out, with its name.
- **REQ-03 — Cuts said:** Each walk that cuts a list shall say what it cut, except where the record shows it.
- **REQ-04 — No false claim:** The truth checks of the enrichments shall read the new files alone, hold their known cases by name, list the faults that no rule sees, and give 0 false on every stored file, also that the text of an item stands in its source at its line.
- **REQ-05 — Targets and context:** A target shall name what the question is about as records, a type or a method that a target names and that is not judged shall be a context abstraction, and no record shall only say what was picked together.
- **REQ-06 — Relation:** The use of a type by a method shall be the relation `depends` from the method to the type.
- **REQ-90 — No old words back:** The package shall add no reading of the new form back into the old words, no old path beside a new one and no option that chooses between them.
- **REQ-91 — Own proof:** The package shall be shown to work by its own tests and the sample, with no review by laminar, no full comparison and no paid run.

Verify: Done when its files equal the sample and the truth checks pass.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, section 9
- source — docs/records/decisions.md, D524 (zz)

## Notes

- Decision: 2026-12-28 — a draft, not refined. The work is 1 pass on its own branch (D524 (zz)).
- From stories 2.5 and 2.6.
- 2026-12-29: built and joined on the branch `write/new-engine`, tip 20b5060b and 1 fixup, and not on the main local branch yet.
- 2026-12-30: left open. Missing: a recorded comparison of the files with the sample. The truth checks pass by the row `truths` of the proof.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the recorded comparison of its files with the sample.
