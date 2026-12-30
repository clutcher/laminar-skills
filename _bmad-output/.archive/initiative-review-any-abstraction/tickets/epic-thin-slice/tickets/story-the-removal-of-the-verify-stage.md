---
id: 25
type: story
title: "The removal of the verify stage"
parent: epic-thin-slice
covers: [E01-REQ-35]
okrs: []
invariants: [INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: low
---

# The removal of the verify stage

## Description

The engine has no refuter and no verifier (D501): their agent files, the verify workflow, the fold and numbering of possible findings and the files of the verify stage leave the engine, in the same step as the judges that replace them.

## Requirements

- **E01-REQ-35 — Verify stage removed:** The refuter and verifier agent files, the verify workflow, the fold and numbering of possible findings and the files of the verify stage shall be removed from the engine, with no change to a file of the code review (D501, INV-10).

## Invariants & Boundaries

- Binding invariants: `INV-10`
- Must not change: any file of the code review, its refuter and its verifier (INV-10).
- Fixed by a ruling: no refuter, no verifier and no vote (D501); the test phase may decide this again on measured results.
- Fixed by the architecture, to drop: `agents/abstraction-review/refuter.md` and `verifier.md`, `workflows/abstraction-review-verify.js`, `merge/PossibleFindingFold.mjs`, `PossibleFindingNumbers.mjs`, `RefuteAndVerifyFiles.mjs`, `RefuteAndVerifyFileText.mjs` and their tests.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-35 | The folders of the engine | None of the files above stands, and no file of the engine names the verify stage | Read and search of the files |
| E01-REQ-35 | The files of the code review | None is changed | Read of the diff |

Verify: Read the diff against the table Agents, workflows, skills and evals; the builder runs no command beyond a read of git (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-10
- source — docs/records/decisions.md, D501, D503

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 (checklist), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - render ReviewResult, SettledFindings, ReportText and render.test read merge.numbered and verify (7.27)
  - MergeStop, PossibleFindings, PlaceChecks, SourceTexts, DecidedFindings and JudgeReturnFiles move to results (7.26)
  - merge command to results (6.4)
  - evals stage-costs and grade-document Stage.VERIFY and document-grade.test (7.28)
  - 'after the verify stage' still stands in evals judges im1/im2/up1.md and README lines 22 and 73 (5.3, 6.5)
  - vocabulary rows generic refuter, verifier, verify workflow; CheckDeclarations marker map still names WM and CF
- 2026-12-30 — Open: no line records the read of the change against the table Agents, workflows, skills and evals. The merged skill review also holds the verify stage of the code review beside this engine.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read of the change against the table Agents, workflows, skills and evals.
