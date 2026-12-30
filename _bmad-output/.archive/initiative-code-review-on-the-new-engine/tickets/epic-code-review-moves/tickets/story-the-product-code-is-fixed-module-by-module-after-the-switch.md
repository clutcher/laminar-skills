---
id: 10
type: story
title: "The product code is fixed module by module after the switch"
parent: epic-code-review-moves
covers: []
invariants: [INV-3]
after: [3]
refined: false
hitl: true
risk: high
---

# The product code is fixed module by module after the switch

## Description

The findings of the review by laminar of the product code are fixed by module, a folder that hides its content. The boundaries between the modules are set first and are done. After the switch, module by module from the bottom up, a small module first, the skill design and its writers fix the folders and then the classes and files of 1 module. It replaces story 3 of epic engine-is-ready.

## Requirements

- **REQ-01 — Order:** The fixes shall be made 1 module at a time from the bottom up, and the first module shall be a small one.
- **REQ-02 — 1 module:** WHEN a module is fixed, the skill `design` and its writers shall fix its folders first and then its classes and files, with the name and the structure of a file fixed together.
- **REQ-03 — Ledger:** WHEN a step of a module ends, the session shall write its time, its cost and its count of findings before and after into the ledger.
- **REQ-04 — Stop:** IF the count of a module did not clearly fall, or its paid cost passed the high estimate, THEN the next module shall not start before the maintainer saw it.
- **REQ-05 — Same review:** WHEN the last module is fixed, the same laminar review at the same scales and judges shall run again.
- **REQ-06 — Tests:** A test that looks double shall be deleted only after the move of its code, and only where the test plan check of the review and planted faults both show that other tests cover it.
- **REQ-07 — Cost:** WHEN a paid run is proposed, the session shall state its estimate, get the go of the person who runs the session and record the measured cost.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 to REQ-04 | The ledger | 1 row per step with time, cost and counts, in the order of the modules | Read |
| REQ-05 | The last review | Its counts beside those of the start | Read of both reports |
| REQ-06 | Each deleted test | The proof of the test plan check and of the planted faults | Read |
| REQ-07 | Each paid run | Estimate, go and measured cost | Session record |

Verify: Done when each module of the ledger has its fixes or a written reason, its time, cost and count of findings before and after stand in the ledger, the same review at the same scales ran again at the end, and every test that was deleted was shown covered by the test plan check and by planted faults.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md
- source — docs/records/decisions.md, D524 (bbb) and (ccc)
- local, not published — .workspace/reports/2026-12-29-module-fixes-ledger.md, the ledger

## Notes

- Decision: 2026-12-29 — D524 (ccc) cuts the fixes by module, after the switch. It replaces the cycles of review and fixes over the whole engine that this story held before, and REQ-05 of that text, a stop after each cycle, is REQ-04 here.
- Done: the boundaries between the modules. The moves took 17 pairs of modules and 66 imports against the order to 0, and a test keeps the order.
- At the start, the review of 2026-12-29 at 5b244da8 counts 647 results at the scales module and class.
- The packages of the ledger, in its order: files, abstractions, code, enrichments and review/abstractions; checks with check-result, and ask; document; run-files, results and report; review/prepare; review/judges; review/findings; review/render, cli, design and workflows. The first one has few findings (44) and stands at the bottom.
- Story 10.2 of the initiative review any abstraction reviewed new code of the same engine; its stored findings count for the module they stand in.
- Decision: 2026-12-29 — D524 (eee): the release 0.80.3 comes before these fixes, because they change only the structure of the product code and no user sees them.
- Next steps: after the release 0.80.3, take the first module with its estimate, run the skill `design` on it, then its writers, then the review of that module alone.
- 2026-12-30: left open. Missing: the fixes of each module of the ledger, or a written reason, its time, cost and counts, and the last review at the same scales. The ledger holds the counts at the start.
- 2026-12-30 — Dropped: moved to epic-judges-become-small-questions/story 8.4, by D526 (a).
