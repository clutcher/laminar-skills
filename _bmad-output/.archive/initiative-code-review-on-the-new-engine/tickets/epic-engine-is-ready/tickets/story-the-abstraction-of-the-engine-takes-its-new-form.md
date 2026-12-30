---
id: 6
type: story
title: "The abstraction of the engine takes its new form"
parent: epic-engine-is-ready
covers: [E01-REQ-01, E01-REQ-14]
invariants: [INV-1, INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [1, 5]
refined: false
hitl: false
risk: high
---

# The abstraction of the engine takes its new form

## Description

The record of an abstraction gets the field `scale` in place of the type, what is known of its name, its body and its role in 3 named parts, and the record of a change beside it. Only the enclosing abstraction is stored, and the inner ones follow from it. The folder of the shared records moves inside the skill `review`, because both skills import it. The case files of the document evals lose their line `Type`, because it holds only the generic value.

## Requirements

- **E01-REQ-14 — Form is a fact:** A script of the new engine shall be able to read whether an abstraction is code, such as from the place of its name, and the new engine shall never use it as a first level that sorts the abstractions (D524 (yy)).
- **REQ-01 — Folder:** WHEN the folder of the shared records has moved, both skills shall import it from its new place, and no file shall stand in the old place.
- **REQ-02 — Scale:** The field `scale` shall hold `variable`, `method`, `class`, `module` or `system`.
- **REQ-03 — No scale:** IF the ladder of the scales has no rung for an abstraction, such as the name of a skill, THEN the record shall leave the field out.
- **REQ-04 — Unknown scale:** IF a file holds another value of `scale` or the old field `type`, THEN the form check shall stop and name the abstraction.
- **REQ-05 — Parts:** What is known of an abstraction shall stand in the parts and fields of section 2 of the architecture, and a mark that does not hold shall be left out.
- **REQ-06 — Unknown mark:** IF a file holds a mark that section 2 of the architecture does not name, THEN the form check shall stop and name it.
- **REQ-07 — A person says no:** WHERE a person gives a file with the value `false` for a mark, the reader shall take it as: no script sets this mark, and shall store no `false`.
- **REQ-08 — Change:** A change shall be a record beside the abstraction, with 1 list of kinds for code and for texts. The kind shall name the side that changed, boundary or internals, only where the source tells it.
- **REQ-09 — Types of fields:** The type of a field shall stand in a list of its own and not among the limits.
- **REQ-16 — Enclosing only:** The file shall store the enclosing abstraction and no list of inner abstractions, and no script shall sort the list of the file.
- **REQ-17 — Ids:** IF 2 records of a file have the same id, or a link names an id that is not there, THEN the form check shall stop and name the id.
- **REQ-18 — Sent answers:** A sent answer shall be a relation of the kind `returns`, and each reader that means only some kinds of relation shall name them.
- **REQ-10 — Line of the cases:** WHEN the scale replaces the type, a script shall take the line `Type` out of every case file of the document evals, or change it where it names a scale, and shall print only a count.
- **REQ-11 — Held-out cases:** The script of REQ-10 shall also change the held-out case files, and nobody shall open them, neither before nor after.
- **REQ-12 — Converter:** WHEN a record of this story changes its form, the converter of the stored runs shall gain the part that turns the stored form into the new one.
- **REQ-13 — Equal:** WHEN the engine command of story 1.5 runs, the new engine shall give equal calls for the 12 document runs and the 308 stored code runs.
- **REQ-14 — Each commit works:** WHILE the story is built, `abstraction-review` shall pass its tests after each commit.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-2` (Proof before payment), `INV-4` (Old path stays)
- Must not change: the messages and the report of the code review, and the wording of each agent.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-14, REQ-02 to REQ-09, REQ-16 to REQ-18 | 1 file for each form, right and wrong | Read, or stopped with the name | Script tests, at no model cost |
| REQ-01 | The tests of both skills | All pass, and the old folder is gone | Script tests, at no model cost |
| REQ-10, REQ-11 | An invented case file, then all case files | The invented file is right; for the others the counts of changed lines and of lines left, which is 0 | Script test, then the count of the script |
| REQ-12 | 1 stored document run, 1 stored code run | Converted there and back, each file is equal | Script tests, at no model cost |
| REQ-13 | 12 document runs, 308 code runs | 4,026 and 12,012 equal calls | Comparison command, at no model cost |
| REQ-14 | Each commit | The tests pass | Script tests, at no model cost |

Verify: Done when the engine command shows 4,026 and 12,012 equal calls, the script counts 0 lines of the old type in the case files, and the tests of both skills pass.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-engine-is-ready/epic-engine-is-ready.md, section Requirements
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, sections 1, 2 and 9, steps 1 to 3
- source — docs/records/decisions.md, D524 (yy)

## Notes

- The main session runs the script of REQ-10 on the held-out files, because a subagent opens none of them.
- Check beyond the criteria: the 4 commands of story 1.5 also run after the move of the folder, because the code review imports it.
- In the larger set of 3,689 stored document runs, 1 difference is known: 3 calls of 1 document, in 3 runs, change the order of 2 texts that stand on 1 line. The larger set is no part of the check. The bar for landing is 0 differences in the 12 document runs and the 308 code runs of story 1.5.
- Decision: 2026-12-27 — the classes `Abstraction`, `Relation` and `AbstractionChange` of the code graph keep their names in this story. Story 2.1 decides on them.
- Decision: 2026-12-27 — the story is built and stays in review, not done, until each open line below is settled.
- Decision: 2026-12-27 — the half of REQ-02 on a deployable service stands now only in story 2.1, REQ-03, because the records of the code review are the first source that names a deployable service.
- Decision: 2026-12-27 — the shapes of a relation and of a stated text in section 2 of the architecture are REQ-12 of story 8.
- Decision: 2026-12-27 — no line is open, and the story is done.

### Evidence, checked 2026-12-27 on commits b23dd4a5 and f00bab3a

Paths without a folder stand in `plugins/laminar/skills/review/scripts/abstractions/`.

- E01-REQ-14: `Abstraction.mjs:126`, `isNamedInCode` reads the place of the name, and no script sorts abstractions by it.
- REQ-01: `plugins/laminar/skills/review/scripts/document/abstractions/` is gone (moved in 7e2c4bdc), and no file names that path.
- REQ-03: `code-run/CodeNode.mjs:15` gives a step, a deciding line and a called operation no scale.
- REQ-04, REQ-06, REQ-17: `AbstractionsFileForm.mjs:118` to `:295` stops and names the abstraction, the key or the id.
- REQ-05: `Abstraction.mjs:74` holds the 3 parts. The keys `decision`, `decider`, `decisionLabel`, `ownText` and `innerParts` still stand on the abstraction, and story 7 has moved `ownText` and `innerParts`, and story 8 moves the other 3. The shapes of a relation and of a stated text are REQ-12 of story 8.
- REQ-07: `AbstractionsFileStep.mjs:51` stores no `false`.
- REQ-08, REQ-09: `AbstractionChange.mjs:3`, and the list `declaredTypes` beside `limits`.
- REQ-10: `.claude/skills/run-eval/scripts/version-5/replace-type-lines.mjs`; a search finds 0 lines `- Type:` in the case files that are not held out.
- REQ-11: b23dd4a5 changes all 28 held-out case files. None was opened in this check.
- REQ-12: `.claude/skills/run-checklist/tests/abstraction-review/stored-run-conversion.test.mjs`, a document run and a code run there and back, and the full checklist is clean with 7,191 tests.
- REQ-14: the full checklist ran clean before b23dd4a5 was committed, with 7,125 tests, as reported to this check, and it is clean on the last commit with 7,191 tests.
- REQ-13: every stored-run comparison has 0 differences, and the 476 prepared fixtures are equal, as reported to this check, which ran none of them. The last engine comparison covers 4,062 files of the 12 document runs and 12,936 files of the 308 code runs, with 0 differences. These are counts of files, which include more than the calls.
- REQ-18: a sent answer is a relation of the kind `returns`. The message lines of `ask/TextsInside.mjs:41` mean every relation with a text, so they name no kind.
- Verify, held-out count: the main session ran the script over 56 case files and it shows 0 lines removed, 0 changed and 0 left, as reported to this check.
- Verify, equal calls: 4,026 calls of the 12 document runs and 12,012 calls of the 308 code runs, as reported to this check. The comparison counts 3 files more for each run than calls.
- REQ-16: the file holds only `enclosingAbstractionId`, and no script sorts the list of the file.
