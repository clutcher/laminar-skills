---
id: 10
type: story
title: "The engine holds the second look and returns covered paths"
parent: epic-engine-is-ready
covers: [E01-REQ-11, E01-REQ-12]
invariants: [INV-1, INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [2]
refined: false
hitl: false
risk: high
---

# The engine holds the second look and returns covered paths

## Description

The second look is what happens after the judges answered: the merge of the findings, the answer finder, the refuter and the verifier. The new engine takes all 4. It also returns a good result, such as a path that a test covers, because the test plan of the code review prints it.

## Requirements

- **E01-REQ-11 — After the answers:** The new engine shall hold the merge of findings, the answer finder, the refuter and the verifier, and shall show the verifier the refutations.
- **E01-REQ-12 — Good results:** The new engine shall return a good result, such as a path that a test covers, beside the findings.
- **REQ-01 — Attempt:** Each attempt to refute shall be a record that names its finding or its covered path, whether it is refuted, and the reason. It shall name a rule only where the refuter names one.
- **REQ-02 — Verdict:** Each verdict shall be a record that names its finding or its covered path and 1 of 4 rulings: keep, lower, combine, reject.
- **REQ-08 — Reject needs a fact:** IF a verdict rejects a finding and names no fact, THEN the engine shall keep the finding.
- **REQ-09 — After the join:** The second look shall run after the join, and only on a finding that no other finding took in.
- **REQ-03 — Place of a good result:** A check result shall hold its covered paths in a list of its own.
- **REQ-04 — Second look equal:** WHEN the refuter and the verifier are compared, the new engine shall give their 604 stored messages. The content of each file that a message names shall equal the new baseline of story 1.5, because such a file holds rule texts of the agents of today.
- **REQ-05 — More messages:** WHEN the merge writes a message that the stored runs do not hold, it shall equal the message of the new baseline of story 1.5.
- **REQ-07 — Call of the second look:** A call of the refuter or the verifier shall name the ids of its findings or covered paths, and no target.
- **REQ-10 — Combine:** WHEN a verdict combines 2 or more failures, also 2 of 1 check, and gives a summary, the engine shall make 1 new finding of them by the rules of section 4 of the architecture. IF 1 of these is missing, THEN each finding shall stay. The first combine shall win over a second one with the same check and over a reject of a member.
- **REQ-14 — Decided combine:** A combined finding shall stay open until the project has decided each of its checks.
- **REQ-15 — Proved question:** WHEN the answer finder proves a question, the refuter shall be asked about it as about a finding, with the found line.
- **REQ-16 — Lowered finding:** WHEN the verifier lowers a finding because a line is missing, and the answer finder had no answer on it before, the answer finder shall be asked for that line. Proved, the finding shall keep the confidence of the judge; cleared, it shall be rejected; not found, it shall stay lowered.
- **REQ-11 — Lists of the verifier:** A run shall be able to say which results the verifier gets together. The verifier shall be asked only where 1 or more attempts refuted.
- **REQ-12 — Same keys:** The refuter, the verifier and the answer finder shall take the agent, the answer schema and the file of a step as the judges do.
- **REQ-13 — Changed file:** IF the content of a file of the second look has changed, THEN the engine shall make a new call.
- **REQ-06 — Each commit works:** WHILE the story is built, `abstraction-review` shall pass its tests after each commit.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-2` (Proof before payment), `INV-4` (Old path stays)
- Must not change: the code review and its agents, and the wording of each agent.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-11, REQ-01, REQ-02, REQ-07 to REQ-09 | 1 finding refuted, 1 not refuted, 1 rejected with no fact, 1 that another took in | The message to the verifier holds the attempts; each verdict names its finding; the third stays; the fourth gets no call | Script tests, at no model cost |
| REQ-10 | A combine of 2 failures with a summary, 1 of 2 failures of 1 check, 1 with no summary, 1 that names 1 failure, 2 that name the same check, 1 with a rejected member | 1 new finding for the first 2, with the lowest confidence; the next 2 keep their findings; the first wins; the combine wins | Script tests, at no model cost |
| REQ-14 | A combined finding of 2 checks, 1 of them decided, then both | Open, then decided | Script tests, at no model cost |
| REQ-15, REQ-16 | 1 proved question; 1 finding lowered for a missing line that is then proved, 1 cleared, 1 not found | A refuter message with the found line; the confidence of the judge; a reject; it stays lowered | Script tests, at no model cost |
| REQ-11 to REQ-13 | 2 results in 1 list with 1 refuted, 1 list with none refuted, 1 answer finder, 1 changed file | 1 call with both attempts; no call; a call with its schema; a new call | Script tests, at no model cost |
| E01-REQ-12, REQ-03 | 1 path that a test covers | It stands in the result beside the findings | Script tests, at no model cost |
| REQ-04, REQ-05 | The stored returns and the baseline | 604 equal messages, and 0 differences to the baseline | Comparison command, at no model cost |
| REQ-06 | Each commit | The tests pass | Script tests, at no model cost |

Verify: Done when a comparison at no model cost shows 604 equal messages of the refuter and the verifier and 0 differences to the new baseline.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-engine-is-ready/epic-engine-is-ready.md, section Requirements
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, sections 4 and 9, step 7
- source — docs/records/decisions.md, D524 (yy)

## Notes

- The count 604 holds the refuter and the verifier only. The screen has its own count in story 1.2.
- Decision: 2026-12-28 — the story is in progress since that day, on the branch write/second-look, built as bf0866f4. It is in review and not landed.
- Decision: 2026-12-28 — the story is landed as 62e5d91a, with the 9 real faults of a review fixed in it, and stays in review: the report of the builder gives no result for the further messages of REQ-05.
- REQ-16 for a lowered finding that the answer finder had an answer on before, checked 2026-12-28: it landed as 5df60d9c in `second-look`, whose 96 tests passed here: a lowered proved question opens no second call.
- REQ-10 for a `reject` of a member that the combining verdict does not name, checked 2026-12-28: it landed as 5df60d9c in `second-look`, whose 96 tests passed here: the member is combined.
- Decision: 2026-12-28 — the story is done: the results of the 2 comparisons on a717ba05 show REQ-05. The tests of the 2 narrow cases landed as 5df60d9c. That commit also changes `results/CheckResults.mjs` and `results/Verdict.mjs` after the trees that the comparisons ran on.

### Evidence, checked 2026-12-28 on the branch write/review-any-abstraction

The tests under `.claude/skills/run-checklist/tests/abstraction-review/`, the comparison tests of `run-eval` and `runs-of-judge-calls` ran here: 1,916 passed. `AS` is `plugins/laminar/skills/abstraction-review/scripts/` and `RS` is `plugins/laminar/skills/review/scripts/`. A test named without a file stands in `second-look`.

- Verify, REQ-04: 533 messages of the refuter and 71 of the verifier are equal, 604 in total, as the builder reports; this check ran no comparison.
- Verify, 0 differences to the baseline: the 9 comparisons of stored runs show no new difference, as reported.
- E01-REQ-11, REQ-09: `AS/results/second-look/` holds the answer finder, the refuter, the verifier and the combine after the join, and a finding that a join took in gets no call.
- E01-REQ-12, REQ-03: `RS/results/CoveredPath.mjs` stands in a list of its own on the check result, and a test shows it beside the findings.
- REQ-01, REQ-02, REQ-07, REQ-08: `RS/results/RefutationAttempt.mjs` and `Verdict.mjs` hold the records, a reject with no fact keeps the finding, and a call of the refuter or the verifier names result ids and no target.
- REQ-10, REQ-14: `Combining.mjs` and the tests of combines, among them the lowest confidence, the first of 2 combines, and a combined finding that stays open until each check is decided.
- REQ-11 to REQ-13: the tests group by `groupResults`, ask the verifier only for a list with a refuted result, read a slot with agent, answer schema and file, and ask again for a changed file.
- REQ-15, REQ-16: the tests give the refuter a proved question with its line, and take proved, cleared and not found on a lowered finding.
- REQ-06: the tests pass at the present commit. This check ran none at 62e5d91a alone.
- `compare-second-look-results.mjs` settles 326 of 326 stored and 4,000 of 4,000 made-up cases alike with 2 known classes that it lists, and fails on 7 seeded faults; the full checklist was clean in the worktree with 7,594 tests; both as reported. Section 10 of the architecture names the known differences.
- REQ-04, REQ-05, on a717ba05, whose `plugins/` and `.claude/` trees equal those of 62e5d91a: `compare-second-look-messages.mjs` with the stored answers gives 476 runs the same and 625 files with 0 differences, 533 of 533 messages of the refuter and 71 of 71 of the verifier with 0 further messages, and with the stand-in answers 476 runs the same and 970 files with 0 differences. Reported to this check.
- `compare-second-look-results.mjs` on a717ba05: 326 of 326 stored and 4,000 of 4,000 made-up cases equal, with 330 known cases of a question that is asked for nothing today, 4 of them with a combine. Reported to this check.
