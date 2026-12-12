---
id: 23
type: story
title: "Verifier: an operation of a holder on what it holds is no business act"
parent: epic-release-0-80-0
after: [1]
refined: false
hitl: false
---

# Verifier: an operation of a holder on what it holds is no business act

## Description

The checking stage drops a must-raise line that it should keep: the Prediction Failure of the class RentalBikes in the eval case `collection-holder-that-also-logs-each-rental`. The cause is a gap in 1 entry of the verifier, and the narrowest fix is 2 sentences of `plugins/laminar/agents/review/verifier.md`.

The trace, in plain words. RentalBikes holds a collection of bikes, and its method add puts a bike into the rental set and also writes a record of that bike to a store. The judge raises the Prediction Failure, because the name of the class promises a holder and the method also writes the record. In the stored suite eval-r790b the refuter refutes the line with the rule that a write to a store that serves a business act is a part of that act, and its reason is that the write records the add, so it serves the act of adding a bike. The verifier rejects the line on the same entry. In the stored suite eval-r790 the same line is not refuted. The 2 files differ only in the belonging answers of the judge, where the second says that add is a yes for the add and the check. In the attribution A/B of the 2 files, the refuter refutes the r790b file 12 of 12 and the r790 file 0 of 12, and the verifier rejects the r790b line in 3 of 12 calls, keeps it in 7 and lowers it in 2. The loss is not variance of the claim text.

The cause is in the business-act entry of `verifier.md`, near line 77. Its sentence that a name which states a read, a check or a calculation states no business act bounds a business act only against those 3 forms. No sentence says that an operation of a holder on what it holds, such as add on a collection, is no business act whose part a store write is. The ruling is in the decisions record, D452. The entry reaches the refuter through the merge of the refute files, so 1 change in `verifier.md` serves both.

## Requirements

- Sentence 2 of the entry names the operation of a holder on what it holds, such as an add to its collection, beside a read, a check and a calculation, as a name that states no business act.
- Sentence 3 of the entry, on the state of a notification, reads as a bound that keeps a field or a type holding that state outside the permission, and not as a clearing clause.
- `plugins/laminar/agents/review/simplicity/judge-class.md`, line 91, changes only where the verifier still rejects the RentalBikes line after the 2 sentences change, and then with its own class-judge A/B.

The gate is a verify-stage A/B by the skill `test-agent-wording`, under D449. Each chain runs the production refuter and then the verifier arm, 12 chains per arm, old body against new body. The input is the stored eval-r790b runs merged again with each body at no model cost, and never a return of an A/B judge arm.

- Targets, which must survive more often than now: case-028 RentalBikes S2 and S5, where S2 survives 9 of 12 with the old body; case-229 VegBox S5, which must hold 12 of 12 with fewer refutations that quote the notification-state sentence.
- Must-not controls, which the entry must still reject: `calculateOverstayFee` S2 and S5 (a log); `ApiForLoanRenewal` S5; the renewal mail items SR1 and SR2; `cancelRental` S2 of case-021 and case-022 (forbidden lines).
- Positive controls: case-030 RentalBikes S2; `cancelRental` S5 of case-021 (an inline mail among the parts).
- Estimate about $9.2, from 10 claims x 12 chains x 2 arms, 240 chains, against $7.37 measured for 192 chains in the verifier A/B of 2026-12-10. Stop at $18.5.

The A/B runs as a second arm in the A/B batch of story 2.2, because both touch `verifier.md`, and the change lands as its own commit.

Verify: Done when the verify-stage A/B shows the targets survive more often than with the old body, no must-not control is cleared, both positive controls hold, and `verifier.md` carries the 2 sentences in 1 commit of its own.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D452, D449
- context — plugins/laminar/agents/review/verifier.md

## Notes

- Decision: 2026-12-11, the story runs before the release suite of story 2.8, and 2.8 waits for it.
- The 2.2 A/B batch may carry this story as a second arm; the commits stay apart.
- 2026-12-12 outcome: done. The A/B record `.claude/skills/test-agent-wording/records/2026-12-12-verifier-own-data-operation.md` passes its rule written before the first call. The wording says "an operation on the data its own class keeps", because the vocabulary retires the word holder, and D452 means the same. Targets, survived of 12 with the 2.2 body and with the new body: case-028 RentalBikes S2 7 and then 12, with rejections 5 and then 0; S5 10 and then 12; case-229 VegBox S5 12 and then 12. Must-not controls, 3 renewal mail claims and case-021 and case-022 `cancelRental` S2: rejected 12 of 12 on both arms. Positive controls, case-030 RentalBikes S2 and case-021 `cancelRental` S5: 12 of 12. No control built from the return of an A/B judge arm was used, by the skill `test-agent-wording`. Verify stage on the 242 stored runs merged again: 96 runs carry a refute file that differs by this entry only, run through the production workflow with 216 agent calls and 0 failed runs; of 189 claims 170 keep their outcome and 19 change, 2 toward reject (case-181 `recalculateCartEntryPrice` S2, which its case forbids, and case-172 `Rentals` S2, which its case does not expect, neither quoting the changed sentences) and the targets toward a surviving outcome. `judge-class.md` stays unchanged, because the verifier no longer rejects the RentalBikes line. Cost: $10.51 for the controls of this change and $6.70 for the verify-stage re-run, measured; the A/B of 2.2 and 2.23 together cost $26.67.
