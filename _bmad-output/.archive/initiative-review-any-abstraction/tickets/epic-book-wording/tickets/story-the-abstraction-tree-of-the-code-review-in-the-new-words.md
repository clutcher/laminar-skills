---
id: 6
type: story
title: "The abstraction tree of the code review in the new words"
parent: epic-book-wording
covers: [E11-REQ-08, E11-REQ-03]
okrs: []
invariants: [INV-1]
context: [_bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md]
after: [2]
refined: true
hitl: false
risk: high
---

# The abstraction tree of the code review in the new words

## Description

The code review's own abstraction tree, the graph and `review-abstractions.json`, names its structure with the new words, and every reader of it follows. It is an internal contract of the plugin.

**Files:** `plugins/laminar/skills/review/scripts/` (`code/extract/tree/AbstractionTree.mjs` and the other tree readers, `code/graph/abstractions/Abstraction.mjs`, `code/graph/CodeGraph.mjs`, `code/extract/`, `code/inputs/source/keys/KeyTree.mjs`, `review/prepare/`, `review/render/`); `plugins/laminar/skills/review/reference.md`; `plugins/laminar/skills/design/scripts/check/TriedNames.mjs` and `RenamesWithoutFinding.mjs`, and `references/design-checks.md` where they describe that tree; `plugins/laminar/skills/abstraction-review/scripts/extract/code-run/CodeRunAbstractions.mjs`; `.claude/skills/run-eval/scripts/` (`suite-compare.mjs`, `one-shot/write-union-review.mjs`, `eval-integrity/check.mjs`); their tests.

| Before | After |
| --- | --- |
| `parent`, `children` of an abstraction of the graph and the tree | `enclosingAbstraction`, `innerAbstractions` |
| `"parent": <id>` in `code-graph.json` and the extracted abstraction | `"enclosingAbstractionId": <id>` |
| `abstractions[].children` in `review-abstractions.json` | `abstractions[].innerAbstractions` |
| `add(child)`, `listChildren(abstraction)` of the graph | `add(innerAbstraction)`, `listInnerAbstractions(abstraction)` |
| `parent`, `children`, `childNames` of `KeyTree` | `enclosingAbstraction`, `innerAbstractions`, `innerAbstractionNames` |

## Requirements

- **E11-REQ-08 — Tree:** The graph, the tree and the files the review writes from them shall use the after names, and no before name for an abstraction.
- **E11-REQ-08 — Readers:** Every script that reads `review-abstractions.json` or `code-graph.json` shall read the after names, the design skill and `run-eval` included.
- **E11-REQ-08 — Unchanged judging:** The prepare command shall give the same judge calls and the same code under review on the same input as before, apart from the renamed keys.
- **E11-REQ-03 — Scope:** The story shall add the files it renames to the path scope of the retired words.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words)
- Must not change: The report files `review.md`, `review-evidence.md` and `review.sarif`; the shape model and design model, which story 7 renames; class inheritance words.
- Done and in-review stories, the decisions record, book quotes and eval fixtures keep their words.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-08 | The review script tests | All pass | `node --test .claude/skills/run-checklist/tests/review-scripts/` |
| E11-REQ-08 | The same eval fixture prepared before and after | Same `code-under-review/` files and judge calls | Diff of 2 prepare runs, no model |
| E11-REQ-08 | `rg -n '\.children\|\.parent\b'` on the review and design scripts | Only file system, parser or inheritance senses, and the folder model until story 7 | Read |

Verify: Run the review script tests and compare 2 prepare runs; both clean.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-book-wording/epic-book-wording.md, section Requirements
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md
- source — docs/records/decisions.md, D512

## Notes

- Phase 1 writes only and runs nothing (D495): every check of the Verification table runs later, by story 10.1 of epic test-evaluate-fix; no paid run here.
- The version rule calls this contract internal, so it is a patch by itself; it ships in the same release as story 7.
- Decision: 2026-12-23 — no reader of the old keys is kept for a run folder or results folder written by 0.80.2 or earlier; by D513, every command that reads a stored `review-abstractions.json` or `code-graph.json` with a retired key (`children`, `parent`, `onParentBoundary`) stops with a message that names the file, the key and the act to take, which is to run the review again, and the release note of story 11.7 says so.
- Assumption: the keys of a YAML key tree are abstractions too, by D512, so `KeyTree` is renamed.
- 2026-12-23 — written in phase 1 for the book words of D512 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 00bcd68d.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (the review script tests and the compare of 2 prepare runs), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Decision: 2026-12-23 — the getters `boundary` and `hidden` of the code graph keep their names, by D513.
- Owed:
  - the release note says that a run folder of the old keys is refused with a message, and that the review must run again
- 2026-12-30 — stays open: the compare of 2 prepare runs of 1 eval fixture, before and after the rename, is not recorded (no record shows the same-output gate of the renamed scripts).
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the compare of 2 prepare runs of 1 eval fixture before and after the rename.
