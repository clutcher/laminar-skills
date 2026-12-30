---
id: 3
type: story
title: "The judge bodies, extractor, guide, abstraction model and reference of the review of any abstraction in the 4 terms"
parent: epic-book-wording
covers: [E11-REQ-05, E11-REQ-03]
okrs: []
invariants: [INV-1]
context: [_bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md]
after: [2]
refined: true
hitl: false
risk: high
---

# The judge bodies, extractor, guide, abstraction model and reference of the review of any abstraction in the 4 terms

## Description

Every text that a judge, the extractor or the architect reads names the structure of an abstraction with the 4 terms, in 1 change, because the check `guide-records` needs each guide sentence byte for byte with its declaration.

**Files:** `plugins/laminar/agents/abstraction-review/` (`judge-unnamed-part-failure-up1.md`, `judge-prediction-failure-pf1.md`, `judge-incomplete-mental-model-im1.md`, `judge-incomplete-mental-model-im2.md`, `extractor.md`); the 6 files of `plugins/laminar/skills/abstraction-guide/`; `plugins/laminar/skills/abstraction-review/` (`abstraction-model.md`, `reference.md`, `SKILL.md`); the lines of `plugins/laminar/evals/abstraction-review/*/expected.md` that copy a body sentence; `_bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md` and `architecture-review-any-abstraction.md`.

Declarations: UP1 `sends: [abstraction, enclosingAbstraction, innerAbstractions]`, `requires: "has(abstraction.name) && size(innerAbstractions) >= 1 && !abstraction.partial"`; PF1 the same `sends`, `requires: "has(abstraction.name) && (has(abstraction.internals) || has(abstraction.visiblePart) || size(innerAbstractions) >= 1)"`.

"named part" becomes "abstraction"; siblings become "the other inner abstractions of the enclosing abstraction"; the word part stays only in the book's sense against detail.

## Requirements

- **E11-REQ-05 — Terms:** The files of this story shall write each of the 4 terms whole, shall hold no parent, child, children, named part or sibling for an abstraction, and shall never call an inner abstraction a part other than as the verdict against detail.
- **E11-REQ-05 — Declarations:** The UP1 and PF1 declarations shall hold the `sends` and `requires` of the Description.
- **E11-REQ-05 — Guard:** The UP1 body shall say that the judge judges each inner abstraction only against the name of the abstraction, that the name of the enclosing abstraction gives context, and that the visible part of the abstraction and the internals of the abstraction are source to read and no answer.
- **E11-REQ-05 — Byte for byte:** Each guide sentence and failure question in the guide shall equal its declaration.
- **E11-REQ-05 — Eval lines:** Each `expected.md` line that copies a body sentence shall equal the new sentence in the same commit.
- **E11-REQ-05 — Source documents:** The PRD and the architecture of the initiative shall name the structure of an abstraction with the 4 terms of D512 and its keys, with no parent, child, children, named part or sibling for an abstraction, and their book quotes shall keep their words.
- **E11-REQ-03 — Scope:** The story shall add its shipped paths to `words.wholeScopes`.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words)
- Must not change: The question of each check, the verdicts `part` and `detail`, `pass` and `fail`, and every book quote.
- Done and in-review stories, the decisions record, book quotes and eval fixtures keep their words.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-05 | The judge files and the guide | The declarations parse; guide sentences equal | Checks `guide-records`, `frontmatter`, `body-form` and the declaration tests |
| E11-REQ-05 | The files of this story | No hit of `words` | Check `words` with the scope of this story |
| E11-REQ-05 | The PRD and the architecture of the initiative | Only the 4 terms and their keys for the structure of an abstraction; any other hit is a book quote or a language or tool sense | `rg -n -iw 'parent\|parents\|child\|children\|named part\|sibling\|siblings\|boundary\|contents'` on the 2 files, then read |
| E11-REQ-05 | The eval cases | The integrity pass reports nothing | Integrity pass of the eval cases, no model |

Verify: Run the checklist and read the classes `words`, `guide-records` and `quotes` for these paths; none reports. Read the grep of the PRD and the architecture.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-book-wording/epic-book-wording.md, section Requirements
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md
- source — docs/records/decisions.md, D512

## Notes

- Phase 1 writes only and runs nothing (D495): every check of the Verification table runs later, by story 10.1 of epic test-evaluate-fix; no paid run here.
- The wording tests of these bodies are the first records of each, owed by story 10.3; no extra A/B.
- The guide title `1 abstraction level inside 1 parent` becomes `1 abstraction level inside 1 enclosing abstraction`; D426 stays as written.
- Decision: 2026-12-23 — this story also rewrites the PRD and the architecture of the initiative in the 4 terms of D512, because builders read them as the source.
- 2026-12-23 — written in phase 1 for the book words of D512 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (the checks `words`, `guide-records` and `quotes`) and story 10.3 (the wording-test records of the 5 bodies), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - for review: cuts to fit 500 words (UP1 `however many` and examples, the PF1 result text, the IM2 writers bullet, the IM1 decision index), which the wording tests of story 10.3 measure
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.2, 13.6 and 13.9 of epic step-engine replaces the judge bodies and the texts that name them. The text above stays as the record of what was written.
- 2026-12-30 — done. Verify: `check.mjs --all` reports 0 defects, the checks `words`, `guide-records` and `quotes` included; a read of the grep of the PRD and the architecture finds only a table of contents, rule and judge names of the code review and boundaries of a diagram. `eval-integrity/check-documents.mjs` reports 25 OK and 0 BROKEN. The owed wording records of the 5 judge bodies are void, because D519 and D520 replaced those bodies.
