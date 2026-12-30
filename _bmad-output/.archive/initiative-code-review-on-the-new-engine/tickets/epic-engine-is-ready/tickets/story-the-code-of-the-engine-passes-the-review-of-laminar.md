---
id: 3
type: story
title: "The code of the engine passes the review of laminar"
parent: epic-engine-is-ready
invariants: [INV-1, INV-3]
after: [12]
refined: false
hitl: true
risk: medium
---

# The code of the engine passes the review of laminar

## Description

The skill `review` of the plugin reads the code that becomes the engine, in 1 or 2 passes (D524 (yy)). Findings on names and structure count in full. The review sees names and structure and not whether the engine asks the right thing, which the stored messages show.

## Requirements

- **REQ-01 — Review:** WHEN story 1.12 is done, the skill `review` shall read the code that becomes the engine in 1 or 2 passes.
- **REQ-02 — Each finding:** WHEN a pass reports a finding, the builder shall fix it or write the reason against it.
- **REQ-03 — Not paid twice:** IF an earlier run of the review read a part of this code and the part is unchanged, THEN this review shall leave that part out and use the stored findings.
- **REQ-04 — Left out:** The review shall leave out the small join of the proof of concept, which does not move, and its open findings shall stay listed.
- **REQ-05 — Still equal:** WHEN the fixes are done, the comparisons of story 1.5 and the stored messages of stories 1.2 and 1.10 shall be equal again.
- **REQ-06 — Cost:** The session shall state the estimate of each pass before it, get the go and record the measured cost.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-3` (Paid runs within limits)
- Must not change: the code review and its agents.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 to REQ-04 | The report | The parts read and left out, each finding fixed or answered | Read |
| REQ-05 | The stored runs | 0 differences | The comparison commands, at no model cost |
| REQ-06 | Each pass | Estimate, go and measured cost | Session record |

Verify: Done when the review report is read, each finding stands fixed or has a written reason, and the comparisons of story 1.5 are equal again.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-engine-is-ready/epic-engine-is-ready.md, section Requirements
- source — docs/records/decisions.md, D524 (yy)
- related — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/tickets/story-the-laminar-review-of-the-new-code-and-its-fixes.md

## Notes

- Story 10.2 of the initiative review any abstraction reviews new code of the same engine; its stored findings count for REQ-03.
- Decision: 2026-12-28 — the price stands and is put to the user: the core only, names and structure, likely $70 to $80 with a stop at $90; the whole engine $155 to $185.
- Dropped: 2026-12-28 — the story is closed as not done. The user ruled that the move continues without this review (D524 (yy)). The price as it was put to the user: the core only, names and structure, likely $70 to $80 with a stop at $90; the whole engine $155 to $185. No pass ran and nothing was spent.
- Decision: 2026-12-28 — the review is not given up, it comes later (D524 (yy)). This story stays dropped and is replaced by stories 10 and 11 of epic code-review-moves, which read the engine and the moved code. It is not taken up again, because epic code-review-moves waits for each story of this epic, and the review now comes near the end of that epic. REQ-03 of story 2 of that epic stands in story 10.
