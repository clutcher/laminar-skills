---
id: 9
type: story
title: "The wording of the code review judge bodies in the 4 terms"
parent: epic-book-wording
covers: [E11-REQ-11, E11-REQ-03]
okrs: []
invariants: [INV-1]
context: [_bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md]
after: [6, 7]
refined: true
hitl: false
risk: high
---

# The wording of the code review judge bodies in the 4 terms

## Description

The bodies of the code review name the structure of an abstraction with the 4 terms. The text is written now; its A/B wording tests are paid and run in phase 2 (story 10.20).

**Files:** `plugins/laminar/agents/review/**/*.md`, the refuter, the verifier and the screen included, where they use the sense (`simplicity/judge-module.md`, `judge-variable.md`, `judge-method.md`, `judge-class.md`; `correctness/judge-validate-at-the-boundary.md`; `verifier.md`; `design/judge-missing-boundary.md`, `judge-entry-boundary.md`, `judge-over-extraction.md`); the labels and keys of the slices they read (`scripts/review/prepare/selection/SectionsByCheck.mjs`, `slices/CodeSlice.mjs`, `slices/FolderInnerAbstractions.mjs`); the lines of `plugins/laminar/evals/review/*/expected.md` that copy a changed sentence.

Names: `childCount` becomes `innerAbstractionCount`; child of a folder becomes inner abstraction; `this folder is new` text keeps its meaning; "internals changed" becomes "the internals of the abstraction changed"; a bare "inner name" names the inner abstraction.

## Requirements

- **E11-REQ-11 — Bodies:** Each code review body shall name the structure of an abstraction with the 4 terms, written whole, apart from book quotes and words of a language.
- **E11-REQ-11 — Slices:** The keys and labels of a slice shall equal the names the body reads.
- **E11-REQ-11 — Words only:** The story shall change no rule, verdict, confidence band or example outcome of a body.
- **E11-REQ-11 — Eval lines:** Each `expected.md` line that copies a changed sentence shall equal it in the same commit.
- **E11-REQ-11 — No paid run:** The story shall run no A/B; story 10.20 owns the wording test of each changed body.
- **E11-REQ-03 — Scope:** The story shall add the code review bodies to `words.wholeScopes`.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words)
- Must not change: `review.sarif` and the reports; how a judge decides; every book quote.
- Done and in-review stories, the decisions record, book quotes and eval fixtures keep their words.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-11 | The bodies | No hit of `words`; `body-form`, `quotes` and `ruled-sentences` clean | Checklist |
| E11-REQ-11 | The diff of each body | Only words of the structure of an abstraction change | Read against the list of changed bodies in the story notes |
| E11-REQ-11 | The slice tests and the fake run of the review workflows | Pass with `innerAbstractionCount` | Tests, fake run |

Verify: Read the diff of the bodies beside the list in the notes, and run the checklist.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-book-wording/epic-book-wording.md, section Requirements
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md
- source — docs/records/decisions.md, D512

## Notes

- Phase 1 writes only and runs nothing (D495): every check of the Verification table runs later, by story 10.1 of epic test-evaluate-fix; no paid run here.
- The builder records in the notes of this story each changed body file, as the input of story 10.20.
- The changed bodies have no new wording record until phase 2; the commit gate does not ask for one on the write branch (D495).
- Assumption: `parent type` in `judge-type-per-variant.md` is class inheritance and stays.
- Changed bodies, the input of story 10.20: `simplicity/judge-module.md`, `simplicity/judge-variable.md`, `simplicity/judge-decision.md`, `simplicity/judge-method.md`, `design/judge-leaked-details.md`, `design/judge-over-extraction.md`, `design/judge-missing-boundary.md`, `design/judge-entry-boundary.md`, `correctness/judge-validate-at-the-boundary.md`, `refuter.md`, `verifier.md`, `simplicity/judge-module-inner-abstractions.md` and `simplicity/judge-class-inner-abstractions.md`, all under `plugins/laminar/agents/review/`; the bodies `judge-method.md`, `verifier.md` and `judge-validate-at-the-boundary.md` change only a bare "inner" in another sense (inner function, inner call, inner check).
- The old arm of the wording test of `simplicity/judge-module.md`, `simplicity/judge-module-inner-abstractions.md` and `simplicity/judge-class-inner-abstractions.md` is the body and the schema of commit 4a2bff37 (0.80.2). `review-judge.js` renamed the schema keys of the module judge, so a measure uses the new schema.
- 2026-12-23 — written in phase 1 for the book words of D512 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 00bcd68d.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (the checklist and the same-output gate) and story 10.20 (the wording-test records of the changed bodies), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - 2 stored `prepare.json` files of the design eval cases keep the old section names
  - a trailing space that an edit may have left shows in the tests of story 10.1
- 2026-12-30 — stays open: no record shows the same-output gate of the renamed scripts, which this story owes. The diff of the 13 bodies is read and changes the structure words and splits some sentences, the checks are clean, and the full suite of D524 is the wording record.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the same-output compare of the renamed scripts.
