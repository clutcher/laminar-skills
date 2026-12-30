---
id: 232
type: story
title: "The boundary check follows each outside value from its entry and reads each entry once"
parent: backlog
after: []
refined: false
hitl: false
risk: medium
---

# The boundary check follows each outside value from its entry and reads each entry once

## Description

The check Validate at the Boundary of the code review shall start from the entry and follow each outside value down, because today it starts from each changed method, so it repeats work and leaves places unchecked.

**When:** after the code review switches to the new engine (story 2.3 of the initiative code-review-on-the-new-engine). That move keeps this check exactly as it is, so the results of the 2 engines can be compared.

**How it works today** (read from the code, not measured on a run):

- `BoundaryPathsWalk.mjs` builds 1 path per changed production method that can receive a value and has an entry method above it, per changed class where no method of it has a path, and per changed entry method that passes a value inward and stands in no other path. Each judged path is 1 call of `judge-validate-at-the-boundary`.
- A path holds at most 3 entry methods, each at most 4 calls above the method, and at most 3 calls that leave the process. A method more than 4 calls below every entry gets no path of its own, so no call reads its lines.
- In a chain of 1 entry and 9 changed methods below it that each receive a value, only the first 4 below the entry are judged, each reads the same entry again, and the entry gets no call of its own because it already stands in those paths.
- A review keeps at most 24 paths, the paths of inner methods first. `prepare.json` of the run folder counts the rest as `notJudged` and lists them with `judged: false` under `boundaryPaths`. The report does not show them.
- The walk follows calls by name and does not follow which argument carries which value.
- No other judge gets the answer of this judge.

**Shop example:** `placeOrder` takes a quantity from a request. The calls go `placeOrder` → `createOrder` → `priceOrder` → `allocateItems` → `reserveStock` → `saveReservation`, and `saveReservation` alone checks that the quantity is above 0. All are changed. Today 4 calls read `placeOrder`, 1 each for `createOrder`, `priceOrder`, `allocateItems` and `reserveStock`, and no call reads the check in `saveReservation`, which is 5 calls below the entry.

**Proposed direction, open for the design and not decided:**

- 1 check per entry method, with the path below it as its view.
- For each outside value, it answers where the value is checked and whether it reaches an exit unchecked.
- Later questions share that answer.
- A method below is asked only where it holds a check of its own, and that check is a repeat only where every entry above the method makes the check.

## Requirements

- **REQ-01 — One read per entry:** WHEN a change holds several methods below 1 entry method, the review shall read that entry method once for Validate at the Boundary.
- **REQ-02 — Any depth:** WHEN a check of an outside value that belongs at the entry boundary stands more than 4 calls below its entry method, the review shall report that check.
- **REQ-03 — Unchecked value:** WHEN an outside value reaches an exit more than 4 calls below its entry method with no check since it came in, the review shall report that value.
- **REQ-04 — Repeat of a check:** WHERE a method holds a check that every entry method above it also makes and that is not the rule of the object that keeps the value, the review shall report that check as a repeat.
- **REQ-05 — Entry without the check:** IF 1 entry method above a method does not make its check, THEN the review shall report no repeat for that check.
- **REQ-06 — Left out:** IF the review leaves a part of an entry method or of the calls below it unjudged, THEN the report shall name that part.
- **REQ-07 — No loss:** WHEN the CP6 eval cases run on the new check, the review shall keep each expected line and add no forbidden line.

## Invariants & Boundaries

- Must not change: the rule of Validate at the Boundary and the book sentences that the judge quotes for it; only the way the check reads the code changes.
- Must not change: the findings of the other checks.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | The shop chain above | `placeOrder` is read once, not once per changed method below it | Prepared run folder of the case, at $0 |
| REQ-02 | The shop chain above, `saveReservation` alone checks the quantity | A finding names the check in `saveReservation` and `placeOrder` | New eval case |
| REQ-03 | A quantity with no check reaches a database write 5 calls below `placeOrder` | A finding names the write and `placeOrder` | New eval case |
| REQ-04, REQ-05 | 2 entry methods reach `reserveStock`, which checks the quantity; in 1 case both entries check it, in the other 1 entry does not | A repeat in the first case, no repeat in the second | New eval cases |
| REQ-06 | A review with more entry methods than it judges | The report names what was not judged | Script test, at $0 |
| REQ-07 | `language-checked-inside-the-order-search` and `language-checked-inside-the-export-creation` | No expected line lost, no forbidden line added | Eval run, with the estimate and the go of the person who pays |

Verify: Done when an invented shop case with a check of the quantity in `saveReservation`, 5 calls below `placeOrder`, gives its finding, `placeOrder` is read once and not once per changed method below it, and the 2 CP6 eval cases lose no expected line and gain no forbidden one.

## References

- code — plugins/laminar/skills/review/scripts/review/prepare/abstractions/walks/BoundaryPathsWalk.mjs
- code — plugins/laminar/skills/review/scripts/review/prepare/relations/BoundaryPathCodeUnderReview.mjs, `MAX_BOUNDARY_PATH_JUDGE_CALLS`
- agent — plugins/laminar/agents/review/correctness/judge-validate-at-the-boundary.md
- evals — plugins/laminar/evals/review/language-checked-inside-the-order-search, plugins/laminar/evals/review/language-checked-inside-the-export-creation
- source — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md

## Notes

- Open question: the design of the check, the proposed direction above included.
- Open question: what the check does with a value that the walk cannot follow, because it follows calls by name and not by argument.
- Assumption: risk is medium, because a wrong result is a missed or false finding on the check of outside data in a review, and it changes no code by itself.
- Waits on the switch of the code review to the new engine (story 2.3 of _bmad-output/.archive/initiative-code-review-on-the-new-engine) because the move keeps this check exactly as it is, so the results of the 2 engines can be compared.
