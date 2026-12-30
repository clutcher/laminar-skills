---
id: 15
type: story
title: "The records: the writer of the 3 files takes over from code-run"
parent: epic-code-review-moves
covers: [E02-REQ-01, E02-REQ-03]
invariants: [INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [14]
refined: false
hitl: false
risk: high
---

# The records: the writer of the 3 files takes over from code-run

## Description

Package B of section 9, *The packages*. It owns `review/prepare/` without the walks and slices, the work of `code-run/`, `extract` and the writing in `plan`.

## Requirements

- **REQ-01 — 1 file:** 1 file shall serve the present judges and the engine, no fact shall be worked out in 2 places, and `code-run/` shall be deleted.
- **REQ-02 — Changes:** A run on a change of the source or on a shape of the skill `design` shall hold 1 record of its change for each judged abstraction and none for a context abstraction, and a run of named files and a document run none.
- **REQ-03 — True changes:** WHERE only the internals or the boundary changed, the record shall say which; a removed abstraction shall have its file and no lines; an abstraction whose only change is in its comments shall not be said to be only used; and a file judged whole with no changed line shall be `unchanged`.
- **REQ-04 — Field groups:** The file shall hold the groups of fields, and a group whose fields changed differently shall have a planted case.
- **REQ-05 — No false claim:** The truth checks shall read the new files alone, hold their known cases by name, list the faults that no rule sees, and give 0 false on every stored file.
- **REQ-06 — Calls in loops:** The writer shall make the relation `calls` from the enrichment of the loops, with a filter only from the loops of the methods that the filter keeps, and a test shall hold the 3 filter cases.
- **REQ-07 — Too large:** IF the file would be longer than a text in Node can hold, THEN the writer shall stop first, name the file and the number of items, say to run a part of the change with `--paths` and leave an empty file, before any answer is asked.
- **REQ-08 — Read time:** A test shall read a file of 20,000 items in less than 10 seconds.
- **REQ-09 — Left out:** `--from-code-run` shall leave records out, or keep them as context, only by the 3 rules that section 9 names.
- **REQ-10 — Name of a file:** The wrong name in `CodeTree.mjs` shall be repaired in a commit of its own, and it changes 4 calls of 2 runs.
- **REQ-90 — No old words back:** The package shall add no reading of the new form back into the old words, no old path beside a new one and no option that chooses between them.
- **REQ-91 — Own proof:** The package shall be shown to work by its own tests and the sample, with no review by laminar, no full comparison and no paid run.

Verify: Done when its files equal the sample, the truth checks pass, and the texts equal those of `code-run/` on the 149 stored code runs before the folder goes.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, section 9
- source — docs/records/decisions.md, D524 (zz)

## Notes

- Decision: 2026-12-28 — a draft, not refined. The work is 1 pass on its own branch (D524 (zz)).
- From stories 2.4, 2.5, 2.13 and the part 10h of story 2.1.
- 2026-12-29: built and joined on the branch `write/new-engine`, tip 20b5060b and 1 fixup, and not on the main local branch yet.
- 2026-12-30: left open. Missing: the files equal the sample. The report of the builder of package B shows 2 of 26 sample runs equal byte for byte, with the other differences decided or from a sample made before part 10f (local, not published). The truth checks pass, and the calls of the 149 code runs are equal.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the comparison of its files with the sample, 2 of 26 equal byte for byte and the other differences decided or from an older sample.
