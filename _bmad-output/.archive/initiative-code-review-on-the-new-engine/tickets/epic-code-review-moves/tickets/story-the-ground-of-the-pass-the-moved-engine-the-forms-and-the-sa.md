---
id: 14
type: story
title: "The ground of the pass: the moved engine, the forms and the sample"
parent: epic-code-review-moves
covers: [E02-REQ-03]
invariants: [INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [1]
refined: false
hitl: false
risk: high
---

# The ground of the pass: the moved engine, the forms and the sample

## Description

Package A of section 9, *The packages*. It comes first, and packages B to F are built at the same time on it.

## Requirements

- **REQ-01 — Folders of the failure scripts:** WHEN the engine moves into the skill `review`, the shipped check files and `Run.mjs` shall keep their folders as they are, `analyse-abstractions/<quality>/<failure>/<marker>.mjs`.
- **REQ-02 — Model:** `abstraction-model.md` shall move with the engine into the skill `review`, and the skill `review` shall import nothing from `abstraction-review`.
- **REQ-03 — 5 changes:** The engine shall have the 5 changes of section 9, among them: a check may stand with no step for what a script finds alone, and where a screen gives no answer its checks run and count as judged.
- **REQ-04 — 3 files and their form:** A run shall keep `abstractions.json`, `enrichments.json` and `run-facts.json`, and a form check shall stop on a key or a form that is not declared, also for each enrichment.
- **REQ-05 — Declarations:** The package shall hold all declarations, the context abstractions of 1 file, the signatures between B and E and the 4 empty commands `extract`, `plan`, `next` and `results`.
- **REQ-06 — Sample:** The sample shall be the stored runs that section 9 names, in the final form, with their messages, answers and reports, and it shall count as a tool and no proof.
- **REQ-90 — No old words back:** The package shall add no reading of the new form back into the old words, no old path beside a new one and no option that chooses between them.
- **REQ-91 — Own proof:** The package shall be shown to work by its own tests and the sample, with no review by laminar, no full comparison and no paid run.

Verify: Done when the 12 document runs and 5 code runs give equal calls after the move, and the form check takes the sample and stops on planted faults.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, section 9
- source — docs/records/decisions.md, D524 (zz)

## Notes

- Decision: 2026-12-28 — a draft, not refined. The work is 1 pass on its own branch (D524 (zz)).
- From stories 2.5, 2.7 and 2.8. The form check and the form of the 3 files were the part 10i of story 2.1.
- 2026-12-29: built and joined on the branch `write/new-engine`, tip 20b5060b and 1 fixup, and not on the main local branch yet.
- 2026-12-30: done. Equal calls after the move: 12 document runs and 308 code runs give the calls and reports of the baseline, 16,998 files with 0 differences (report of the builder of package A, 1 run, local, not published). The pass is on public `main` with release 0.80.3 (https://github.com/clutcher/laminar-skills/pull/16, commit 0de7df05 and the commits after it).
- 2026-12-30: done. The form check: the row `forms` of the proof is green on 2,133 of 2,133 runs, and `abstractions-file-form.test.mjs` holds the refusals of planted faults. The proof command ran on 2,133 stored runs (the run log of the builder, local, not published).
