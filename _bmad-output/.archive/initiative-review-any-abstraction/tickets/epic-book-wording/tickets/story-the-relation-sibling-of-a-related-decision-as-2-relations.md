---
id: 11
type: story
title: "The relation sibling of a related decision as 2 relations"
parent: epic-book-wording
covers: [E11-REQ-13, E11-REQ-03]
okrs: []
invariants: [INV-1]
context: [docs/records/decisions.md, .claude/skills/move-the-version/data/consumer-contract.md, .claude/skills/run-checklist/data/vocabulary.md]
after: [10]
refined: true
hitl: false
risk: medium
---

# The relation sibling of a related decision as 2 relations

## Description

The code review relates an open result to a decision of the same check by the relation `sibling`, which names 2 relations and which D512 retires. It becomes 2 relations (D513): `otherInnerAbstraction` for 2 members of 1 declaring class at the same scale, and `nestedTypeOfTheSameName` for 2 nested types with 1 simple name, also in different classes. `memberAndClass` stays.

**Files:**

- `plugins/laminar/skills/review/scripts/review/render/verdicts/RelatedDecisions.mjs` (`RELATION`, `isASibling`, `findRelationToTheDecision`, comments).
- `plugins/laminar/skills/review/scripts/review/render/reports/EvidenceReport.mjs` (the relation texts), and every other reader of the value or the text that a search finds.
- `.claude/skills/run-checklist/tests/review-scripts/decision-reach.test.mjs`, `related-decision-gone-member.test.mjs`, and every other test that reads the value or the text.
- `.claude/skills/move-the-version/data/consumer-contract.md`, the row of the render input `--decided-review`.
- `.claude/skills/run-checklist/data/vocabulary.md`, the row `related decision`.
- `.claude/maintainer-settings.json`, `words.wholeScopes` and `words.wholeScopesLeftOut`.

## Requirements

- **E11-REQ-13 — Other inner abstraction:** WHEN an open result and a decision of the same check hold 2 members of 1 declaring class at the same scale, the code review shall name the relation `otherInnerAbstraction`.
- **E11-REQ-13 — Nested type:** WHEN they hold 2 nested types with 1 simple name, in 1 class or in different classes, the code review shall name the relation `nestedTypeOfTheSameName`.
- **E11-REQ-13 — Texts:** `review-evidence.md` shall say `the same check on another inner abstraction of the same class` for the first relation and `the same check on a nested type of the same name` for the second.
- **E11-REQ-13 — Same reach:** The set of decisions that relate to each result shall stay the same, and `memberAndClass` shall keep its value and its text.
- **E11-REQ-13 — Old value:** The code review shall write no relation `sibling` and keep no reader of it.
- **E11-REQ-13 — Release note:** The row of the consumer contract shall name both new values and texts for the next version move after 0.80.2, and the pull request of that release shall carry the line of the release note.
- **E11-REQ-13 — Vocabulary:** The row `related decision` shall name the 3 relations and hold no `sibling` as a name in force.
- **E11-REQ-03 — Scope widens:** The files that this change frees of a retired word shall be in the scope of the check `words`.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words)
- Must not change: Which decisions relate to which results, the status and the counts of a result, the property `related_decisions` apart from the value of `relation`, and what any judge reads.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-13 | 2 members of 1 declaring class at the same scale | `otherInnerAbstraction` and its text | 1 test |
| E11-REQ-13 | 2 nested types of 1 name in different classes | `nestedTypeOfTheSameName` and its text | 1 test |
| E11-REQ-13 | A member and the class that declares it | `memberAndClass`, as before | 1 test |
| E11-REQ-13 | The cases of the 2 test files that relate nothing, and those that relate | The same decisions relate to the same results | The 2 test files |
| E11-REQ-13 | A search for `sibling` in the files above | No relation value, text or name in force | Read |
| E11-REQ-03 | The checklist | Class `words` and `vocabulary-consistency` report nothing for these files | Run |

Verify: In phase 2, run `node --test` on `decision-reach.test.mjs` and `related-decision-gone-member.test.mjs`; 1 test per relation passes.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-book-wording/epic-book-wording.md, section Requirements
- source — docs/records/decisions.md, D513
- source — docs/records/decisions.md, D512

## Notes

- Phase 1 writes only and runs nothing (D495): every check of the Verification table runs later, by story 10.1 of epic test-evaluate-fix; no paid run here.
- No judge reads the value, so the change needs no wording test (D513).
- Assumption: the release note is the text of the pull request and the contract row, because the repository holds no changelog, as in story 11.7.
- Assumption: it follows story 11.10, because both edit `words.wholeScopes` and the vocabulary; a freed file that story 11.10 already added is added once.
- 2026-12-23 — written in phase 1 for the book words of D512 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 00bcd68d.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (`decision-reach.test.mjs` and `related-decision-gone-member.test.mjs`), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - the release note line in the text of the pull request: the `relation` of `related_decisions` in `review.sarif` no longer takes `sibling`: it is `otherInnerAbstraction` ("the same check on another inner abstraction of the same class" in `review-evidence.md`) or `nestedTypeOfTheSameName` ("the same check on a nested type of the same name"); `memberAndClass` is unchanged, and no reader of the old value is kept
- 2026-12-30 — done. Verify: `node --test` on `.claude/skills/run-checklist/tests/review-scripts/*.test.mjs` passes 4481 of 4482 with 1 skip, `decision-reach.test.mjs` and `related-decision-gone-member.test.mjs` among them; `decision-reach.test.mjs` holds a test for `otherInnerAbstraction`, for `nestedTypeOfTheSameName` and for `memberAndClass`; no `sibling` stands under `plugins/laminar/skills/review/scripts/review`.
