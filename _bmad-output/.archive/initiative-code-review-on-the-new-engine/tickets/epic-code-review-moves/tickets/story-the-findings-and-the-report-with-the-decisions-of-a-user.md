---
id: 18
type: story
title: "The findings and the report, with the decisions of a user"
parent: epic-code-review-moves
covers: [E02-REQ-03]
invariants: [INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [14]
refined: false
hitl: false
risk: high
---

# The findings and the report, with the decisions of a user

## Description

Package E of section 9, *The packages*. It owns `review/findings/`, `review/render/`, the second look, the decisions of a user and `results`.

## Requirements

- **REQ-01 — Finding:** The results of each judge and of each script check shall be findings in the form of the engine, with the other places of a finding in `alsoAt`, and the report and the second look shall read them.
- **REQ-02 — Decisions from old folders:** No decision of a user shall be lost because a folder is old, and none shall apply to code that it cannot confirm. The 194 stored decisions with a lines fingerprint shall give 185 confirmed, 8 with changed code and 1 with no lines, and a decision with no fingerprint shall stay decided and be named in the output and the report.
- **REQ-03 — Folders on disk:** Each folder that a user has on disk shall be read or stopped as section 9 says. A run folder with paid answers of an earlier version shall stop `next` and `results` before they write or ask, and say to start the review again.
- **REQ-04 — Names of lines:** The name and the scale of every line of every file of a run shall equal those of today, also in a run on a patch and with a target that is gone, and the time shall be measured on a large repository.
- **REQ-05 — Code graph:** IF `extract` ran again and `plan` did not, THEN `results` shall stop and say to run `plan`.
- **REQ-06 — Equal reports:** The stored answers under the new calls shall leave no call open and give equal report files, apart from the known differences of section 9.
- **REQ-90 — No old words back:** The package shall add no reading of the new form back into the old words, no old path beside a new one and no option that chooses between them.
- **REQ-91 — Own proof:** The package shall be shown to work by its own tests and the sample, with no review by laminar, no full comparison and no paid run.

Verify: Done when from the sample and its stored answers each report is equal and the stored decisions give 185, 8 and 1.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, section 9
- source — docs/records/decisions.md, D524 (zz)

## Notes

- Decision: 2026-12-28 — a draft, not refined. The work is 1 pass on its own branch (D524 (zz)).
- From stories 2.6 and 2.7.
- 2026-12-29: built and joined on the branch `write/new-engine`, tip 20b5060b and 1 fixup, and not on the main local branch yet.
- 2026-12-30: done. Each report equal: the row `reports` is green, 2,356 of 2,380 with 24 known differences, which REQ-06 allows, and 128 of 130 with 2 known on the sample. The proof command ran on 2,133 stored runs (the run log of the builder, local, not published). The pass is on public `main` with release 0.80.3 (https://github.com/clutcher/laminar-skills/pull/16, commit 0de7df05 and the commits after it).
- 2026-12-30: done. The stored decisions give 185 confirmed, 8 with changed code and 1 with no lines (report of the builder of package E, local, not published; the row `decisions` is green).
