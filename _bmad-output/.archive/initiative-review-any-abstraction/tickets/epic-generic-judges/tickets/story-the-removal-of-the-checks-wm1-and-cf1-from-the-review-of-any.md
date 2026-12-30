---
id: 12
type: story
title: "The removal of the checks WM1 and CF1 from the review of any abstraction"
parent: epic-generic-judges
covers: [E03-REQ-17]
okrs: []
invariants: [INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: low
---

# The removal of the checks WM1 and CF1 from the review of any abstraction

## Description

The review of any abstraction drops the checks Working Memory Overload and Compression Failure (D503): their judge files, check records, eval case files and lines and guide sections leave, in the same step as the judges that stay.

## Requirements

- **E03-REQ-17 — WM1 and CF1 removed:** The judge files, check records, eval case files and lines, guide sections and vocabulary rows of WM1 and CF1 shall be removed from the review of any abstraction, with no change to the code review (D503).

## Invariants & Boundaries

- Binding invariants: `INV-10`
- Must not change: the code review and its own rules on working memory and compression (INV-10).
- Fixed by a ruling: D503 drops WM1 and CF1; the gate `Minimum parts` only they used leaves with them.
- Fixed by the architecture, to drop: `agents/abstraction-review/judge-working-memory-overload-wm1.md`, `judge-compression-failure-cf1.md`, `evals/abstraction-review/judges/wm1*.md` and `cf1*.md`, the WM and CF lines of the cases, and the sections of the guide (the guide itself is rewritten in epic E07).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-17 | The folders of the review and its evals | No file, line or record of WM1 or CF1 stands | Read and search of the files |
| E03-REQ-17 | The files of the code review | None is changed | Read of the diff |

Verify: Read the diff against the tables of the architecture; the builder runs no command beyond a read of git (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-generic-judges/epic-generic-judges.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-22
- source — docs/records/decisions.md, D503

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 (checklist), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - a shell sed edit by the builder broke the brief (harmless)
  - CheckDeclarations marker map still names the WM and CF names
- 2026-12-30 — done. Verify: a search for `WM1` and `CF1` in `plugins/laminar`, the checklist scripts and `run-eval` finds nothing; the write-phase commit of the review by failure in the local history changes no file of the code review. The markers `WM` and `CF` in `FailureMarkers.mjs` are failure markers of the code review, which runs in the same skill now.
