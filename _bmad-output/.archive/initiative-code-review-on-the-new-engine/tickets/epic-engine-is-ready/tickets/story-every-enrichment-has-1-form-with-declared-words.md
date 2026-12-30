---
id: 7
type: story
title: "Every enrichment has 1 form with declared words"
parent: epic-engine-is-ready
covers: [E01-REQ-04]
invariants: [INV-1, INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [6]
refined: false
hitl: false
risk: high
---

# Every enrichment has 1 form with declared words

## Description

An enrichment is what a script prepares for a question, such as the callers of a method. Every enrichment has the same form and stands in a file beside the abstractions. A generic form can hide a missing or a misspelled word, so each enrichment name declares its words, which are the roles of its items, and the form check reads the declaration. 4 enrichments of the engine are the first users.

## Requirements

- **E01-REQ-04 — Inputs of a question:** The new engine shall give a question what it needs as text or as a file, prepared by scripts and reused.
- **REQ-18 — Used again:** The new engine shall find an enrichment by its name and its target, so a prepared input is used again.
- **REQ-01 — 1 form:** An enrichment shall hold its name, its target and its items, and an item shall hold only a role, a kind, an id of its own, the id of a record, a name, a place, a text, a value and further items.
- **REQ-02 — About the run:** An enrichment with no target shall be about the whole run.
- **REQ-03 — 1 declaration:** Each enrichment name shall have 1 declaration, and its writer and its readers shall import it from there. A declaration that both skills read stands in the scripts of the code review, because only the other skill imports from them.
- **REQ-04 — What it declares:** A declaration shall give each role under the item it belongs to, whether the role may be missing, how often it may stand, the fields that each such item carries and the fields that are optional.
- **REQ-05 — Unknown role:** IF an item has a role that is not declared at that place, THEN the form check shall stop and name the enrichment, its target and the role.
- **REQ-06 — Missing role:** IF an enrichment with items, or 1 of its items, lacks a role that may not be missing, THEN the form check shall stop and name the same 3 things.
- **REQ-07 — Missing field:** IF an item lacks a field that its role carries, THEN the form check shall stop and name the field.
- **REQ-08 — Field not declared:** IF an item holds a field that its declaration does not name, THEN the form check shall stop and name the field.
- **REQ-09 — Unknown name:** IF an enrichment has a name with no declaration, THEN the form check shall stop and name it.
- **REQ-10 — Nothing found:** IF an enrichment has no items, THEN the form check shall pass it, because it says that a script looked and found nothing.
- **REQ-11 — Reader:** IF a reader asks for a role that the declaration does not hold at that place, THEN the read shall stop and name the role.
- **REQ-12 — First 4:** The pieces of the internals of a text, the text on the heading itself, the sentences that check a rule and the names that may be 1 thing shall be enrichments, and no other record shall hold them.
- **REQ-13 — Converter:** WHEN 1 of the 4 enrichments changes its form, the converter of the stored runs shall gain the part that turns the stored form into the new one.
- **REQ-14 — Equal:** WHEN the engine command of story 1.5 runs, the new engine shall give equal calls for the 12 document runs and the 308 stored code runs. The names of the fields in `found.md` and the coverage files follow the new form.
- **REQ-16 — Empty inner list:** IF an item holds an empty list of items, THEN the form check shall pass it as if the list were not there, and the writer shall leave the list out.
- **REQ-17 — Target:** A target shall hold 1 or more ids of abstractions or decisions, and the same ids in another order shall be the same target.
- **REQ-15 — Each commit works:** WHILE the story is built, `abstraction-review` shall pass its tests after each commit.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-2` (Proof before payment), `INV-4` (Old path stays)
- Must not change: the messages and the report of the code review, and the wording of each agent.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-04, REQ-01 to REQ-04, REQ-12, REQ-18 | The 4 enrichments | Written, checked and read by the engine | Script tests, at no model cost |
| REQ-05 to REQ-09 | 1 wrong file each: unknown role, role under the wrong item, missing role, missing field, field not declared, unknown name | A stop that names the enrichment and the fault | 1 script test each |
| REQ-10, REQ-16 | An enrichment with no items and a declaration with required roles; an item with an empty list | Both pass | Script tests, at no model cost |
| REQ-17 | 1 enrichment about 2 abstractions, asked for with the 2 ids in the other order | It is found | Script tests, at no model cost |
| REQ-11 | A reader with a misspelled role | A stop that names the role | Script tests, at no model cost |
| REQ-13 | 1 stored document run, 1 stored code run | Converted there and back, each file is equal | Script tests, at no model cost |
| REQ-14 | 12 document runs, 308 code runs | 4,026 and 12,012 equal calls | Comparison command, at no model cost |
| REQ-15 | Each commit | The tests pass | Script tests, at no model cost |

Verify: Done when the engine command shows 4,026 and 12,012 equal calls and each wrong file of the tests stops the form check with the name of its fault.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-engine-is-ready/epic-engine-is-ready.md, section Requirements
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, sections 3 and 9, step 4
- source — docs/records/decisions.md, D524 (yy)

## Notes

- The declaration gives no type of a value and no condition between 2 roles, so a wrong value is not found.
- A role that may be missing and was forgotten is not found either. So a script writes a count also where it is 0.
- In the larger set of 3,689 stored document runs, 1 difference is known: 3 calls of 1 document, in 3 runs, change the order of 2 texts that stand on 1 line. The larger set is no part of the check. The bar for landing is 0 differences in the 12 document runs and the 308 code runs of story 1.5.
- Decision: 2026-12-27 — the story is started.
- Decision: 2026-12-27 — the story is done.

### Evidence, checked 2026-12-27 on commit bb0f18f7

Paths without a folder stand in `plugins/laminar/skills/review/scripts/enrichments/`. The tests are `enrichment-form`, `enrichments-of-a-given-file`, `enrichments-after-the-plan` and `stored-run-conversion` under `.claude/skills/run-checklist/tests/`, and their 83 tests passed in this check.

- E01-REQ-04, REQ-18: `file/EnrichmentsFile.mjs` finds an enrichment by its name and its target.
- REQ-01, REQ-02: `EnrichmentItems.mjs` and `Enrichment.mjs` hold the 1 form, and an enrichment with no target is about the run.
- REQ-03: each of the 4 names has 1 declaration under `declarations/`, and writers and readers of both skills import it from there.
- REQ-04: `EnrichmentItems.mjs` reads the role, `mayBeMissing`, `times`, `has`, `mayHave` and the inner items of a declaration.
- REQ-05 to REQ-09: `EnrichmentItems.mjs` and `file/EnrichmentsFile.mjs` stop on each fault, and `enrichment-form` holds a wrong file for each.
- REQ-10, REQ-16, REQ-17, REQ-11: `enrichment-form` holds a test for each.
- REQ-12: `plugins/laminar/skills/review/scripts/abstractions/AbstractionsFileForm.mjs` refuses the 4 old keys and names the enrichment that holds each.
- REQ-13: `stored-run-conversion` converts a document run and a code run there and back.
- REQ-14: the 9 comparisons show 0 differences, and 4,026 and 12,012 calls are equal, as reported to this check, which ran no comparison.
- REQ-15: the full checklist is clean with 7,291 tests on the joined state, as reported to this check.
- Review: the 10 findings of the reviewer are fixed, as reported to this check.
- The comparison of the 476 prepared fixtures gives 476 same and 0 differ on the joined state of 2026-12-27, as reported to this check. No requirement of this story names it.
