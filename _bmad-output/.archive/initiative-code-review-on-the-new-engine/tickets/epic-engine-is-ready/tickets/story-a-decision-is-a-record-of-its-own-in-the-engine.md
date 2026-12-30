---
id: 8
type: story
title: "A decision is a record of its own in the engine"
parent: epic-engine-is-ready
covers: [E01-REQ-03]
invariants: [INV-1, INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [7]
refined: false
hitl: false
risk: high
---

# A decision is a record of its own in the engine

## Description

A decision is a rule of the business or of the design. It gets a record beside the abstractions, with the abstraction it stands in and each place there that states it. Today a decision is an abstraction with a mark, and the second place of the same statement stands only in the list of its places. The same rule under 2 abstractions stays 2 records.

## Requirements

- **E01-REQ-03 — Decision:** The new engine shall keep a decision as a record of its own, with its sentence and its places, also where no place is an abstraction; a business rule and a design decision both count (D524 (yy)).
- **REQ-01 — Places:** WHEN 1 statement stands in 2 places under 1 abstraction, the record shall hold both, and every message and citation shall read the first. WHEN it stands under 2 abstractions, the engine shall keep 2 records.
- **REQ-09 — Title:** WHEN a decision is the own rule of an abstraction, such as of a heading, the record shall name that abstraction as its title and hold no id of its own, and the id of the title shall name the decision in each call and result. An abstraction shall be the title of 1 decision at most.
- **REQ-10 — Context:** WHERE a decision is given as context only, no check shall judge it.
- **REQ-11 — 1 report entry:** WHEN 1 finding is on a decision and 1 on its title, the report shall show them as 1 entry where they rest on the same lines, as today.
- **REQ-02 — Nobody responsible:** The record shall hold no field for who is responsible, because a script works it out from the `owns` relation or the place, and a question asks where it finds nobody.
- **REQ-03 — Who decides:** WHEN the first place of a decision is a line of code, a script shall give the abstraction around the line as the one that decides, also in a file that a person writes.
- **REQ-04 — Text:** WHEN the first place of a decision is a sentence, a script shall name the one that decides only where 1 owner is stated by a relation `owns`. In code, 1 stated owner shall go before the abstraction around the line.
- **REQ-05 — 2 records:** WHEN 2 sentences may be 1 decision, the engine shall keep 2 records, because their sameness is the answer of a check.
- **REQ-12 — Relation and stated text:** A relation and a stated text shall take the shapes of section 2 of the architecture, with `statement` and `surroundingBlocks` in a relation and `cell` in a stated text, and the converter of the stored runs shall gain the part that turns the stored shapes into the new ones.
- **REQ-06 — Converter:** WHEN a decision changes its form, the converter of the stored runs shall gain the part that turns the stored form into the new one.
- **REQ-07 — Equal:** WHEN the engine command of story 1.5 runs, the new engine shall give equal calls, an equal report and an equal `findings.json` for the 12 document runs and the 308 stored code runs. `results.json` shall hold the same results, and only their order may differ.
- **REQ-13 — Order:** The engine shall put abstractions and decisions together by the rule of section 2 of the architecture, and shall sort neither list.
- **REQ-14 — More than a sentence:** WHERE a person writes a rule with a change, a limit, a visible part or a thing inside it, the file shall hold it as an abstraction with a decision that has it as its title, and the engine shall ask the same calls as before.
- **REQ-15 — Counts and results:** Each check shall give a result for each plain decision, and a printed count of abstractions shall hold the plain decisions.
- **REQ-16 — Partial change:** WHEN a changed abstraction has no internals and its only inner thing is a plain decision, the engine shall not mark its change as stated only in part.
- **REQ-17 — Stops:** WHEN a file holds `decision` or `decider` on an abstraction, a change of a plain decision, a thing inside a plain decision or a second decision with 1 title, the form check shall stop and say what to write in its place.
- **REQ-18 — No heading:** A place with no `heading` shall give the same questions as one with an empty heading.
- **REQ-20 — Only a source:** A place shall need only its `source`, in the abstractions file and in an enrichment. No `toLine` shall mean the 1 line `fromLine`, and no `fromLine` the whole source. IF a place has a `toLine` and no `fromLine`, or a key that is not declared, THEN the form check shall stop. A stated text of an abstractions file shall still need its lines.
- **REQ-19 — Possible decider:** The 1 stated owner of a decision shall count among the possible deciders of the other decisions.
- **REQ-08 — Each commit works:** WHILE the story is built, `abstraction-review` shall pass its tests after each commit.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-2` (Proof before payment), `INV-4` (Old path stays)
- Must not change: the messages and the report of the code review, and the wording of each agent.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-03 | 1 business rule and 1 design decision, each told by no abstraction | 2 records with their places | Script tests, at no model cost |
| REQ-01 to REQ-05, REQ-09 to REQ-11 | 1 case each | The record as required | Script tests, at no model cost |
| REQ-06, REQ-12 | 1 stored document run, 1 stored code run | Converted there and back, each file is equal but for the place of a decision in the list | Script tests, at no model cost |
| REQ-13 | Rules on the lines 8, 5 and 3; a row and a rule on 1 line | The order of the file; the row first | Script tests, at no model cost |
| REQ-14 | A heading with its own rule, a heading that equals its rule, a rule with marks in its name, a removed rule, a rule with a limit, a thing inside a rule | The same calls as before the step | Script tests, at no model cost |
| REQ-15, REQ-16 | A modified price list whose only inner thing is a rule | The counts hold the rule; the change is not partial | Script tests, at no model cost |
| REQ-01, REQ-11 | A rule 2 times under 1 heading, and under 2 headings; 2 findings on a title, on 1 line and on 2 | 1 record, 2 records; 1 entry, 2 entries | Script tests, at no model cost |
| REQ-17 to REQ-19 | Each of the 4 forms; a page with no heading above its first text; a desk that owns 1 rule and is named in another | A stop with its way out; equal fields; the desk is a possible decider | Script tests, at no model cost |
| REQ-20 | An enrichment with a place of only a source, 1 with only a first line, 1 with only a last line, 1 with no source | The first 2 pass; a stop for the last 2 | Script tests, at no model cost |
| REQ-07 | 12 document runs, 308 code runs | 4,026 and 12,012 equal calls, equal reports and `findings.json` | Comparison command, at no model cost |
| REQ-08 | Each commit | The tests pass | Script tests, at no model cost |

Verify: Done when the engine command shows 4,026 and 12,012 equal calls, and a test holds a business rule and a design decision that stand in no abstraction.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-engine-is-ready/epic-engine-is-ready.md, section Requirements
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, sections 2 and 9, step 5
- source — docs/records/decisions.md, D524 (yy)

## Notes

- Decision: 2026-12-27 — REQ-12 stands in this story, because the statements of a decision are the next records that hold a stated text. REQ-07 holds for it too.
- In the larger set of 3,689 stored document runs, 1 difference is known: 3 calls of 1 document, in 3 runs, change the order of 2 texts that stand on 1 line. The larger set is no part of the check. The bar for landing is 0 differences in the calls, hashes, reports and `findings.json` of the 12 document runs and the 308 code runs of story 1.5. The order of the list in `results.json` may differ in the runs that section 10 of the architecture names, and the list is equal as a set.
- The builder of step 5 reports the new wording for the sentence of D427 that makes a rule with no owner an abstraction of its own.
- Decision: 2026-12-27 — the story is in progress since that day, on the branch write/decision-record.
- Decision: 2026-12-27 — the story is built on the branch write/decision-record and is in review.
- Decision: 2026-12-27 — the story is done.

### Evidence, checked 2026-12-27 on commit 152d4362

The tests are `decision-records`, `decision-statements`, `plain-decision-or-title`, `decision-owners` and `stored-run-conversion` under `.claude/skills/run-checklist/tests/abstraction-review/`, and their 102 tests passed in this check. Paths below stand in `plugins/laminar/skills/`.

- E01-REQ-03, REQ-02: `review/scripts/abstractions/Abstraction.mjs:120` lists the keys of a decision, and none says who is responsible.
- REQ-01, REQ-05, REQ-09, REQ-10, REQ-11: `decision-records` and `decision-statements` hold a case for each.
- REQ-03, REQ-04, REQ-19: `abstraction-review/scripts/ask/DeciderOfADecision.mjs` takes 1 stated owner before the abstraction around a line of code, and `decision-records` holds the cases.
- REQ-06, REQ-12: `AbstractionsFileForm.mjs` takes `statement`, `surroundingBlocks` and `cell` and stops on the former keys, and `stored-run-conversion` converts there and back.
- REQ-07: the 308 code runs are equal, and the 12 document runs are equal but for the order in `results.json` of 5 runs, as reported to this check, which ran no comparison. 2,110 random code runs are equal, as reported.
- REQ-13: `review/scripts/abstractions/file/AbstractionsAndDecisions.mjs` sorts neither list.
- REQ-14, REQ-16, REQ-17, REQ-18, REQ-20: `plain-decision-or-title` and `decision-records` hold a case for each.
- REQ-15: the results, the plan and the printed count read `listAbstractionsAndDecisions`, in `results/CheckResults.mjs`, `cli/PlannedRun.mjs` and `cli/FirstCommands.mjs` under `abstraction-review/scripts/`.
- REQ-08: the full checklist is clean with 7,373 tests, as reported to this check.
- Review: the findings of the reviewer are fixed, as reported to this check.
- The read abstractions of `run-007` differ from their baseline by the headers of a further row, and section 10 of the architecture names it.
- D427 holds its new sentence.
- The comparison of the 476 prepared fixtures ran on 152d4362: 476 the same, 0 differ. No requirement of this story names it.
