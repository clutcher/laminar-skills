---
id: 131
type: story
title: "Code-style: a convention fix that moves a name checks the name in its new place"
parent: backlog
after: []
refined: true
hitl: false
risk: medium
---

# Code-style: a convention fix that moves a name checks the name in its new place

## Description

A fix of a convention finding that moves a name checks the name again in its new place, so the new place does not break a naming rule. Rank 6 of D407.

## Requirements

- **REQ-01 — Name recheck:** WHEN a fix of a convention finding moves a name, the code-style text shall have the name checked again in its new place.
- **REQ-02 — Same rules:** The code-style text shall apply the same naming rules to the new place as to the old one.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.
- Must not change: any other rule of the text or the script that this ticket does not name.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | A convention fix that moves a name into a place with another naming rule, against its controls | The writer checks the name in the new place | Wording A/B of the code-style text |

Verify: The wording A/B of the code-style text passes with its controls.

## References

- parent — _bmad-output/backlog/backlog.md
- source — docs/records/decisions.md, D407

## Notes

- Decision: 2026-12-07 — D409: this ticket waits on the close of the team-setup initiative, and its order is the ranked order of D407.
- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
- Decision: 2026-12-12 — set aside out of release 0.80.0 (it was story 2.15 of epic release-0-80-0), by the stop rule that its harness fixed before any run: in the smoke run (run 00) the writer with the old texts already renamed the moved constant to a name that says what it limits, ORDER_NUMBER_PART_COLUMN_LENGTH, so the miss does not reproduce on the old texts and the sentence has nothing to fix on that case.
- Content kept: a sentence pair for `plugins/laminar/skills/code-style/references/naming.md` section 2, after "Where the outer name is general, the inner name carries the meaning.", in the same paragraph: "Where you move a name to another outer name, such as a constant into the class that uses it, judge it again beside the new outer name. Rename it where the new outer name does not give the meaning that the old one gave.", derived from the book sentence "The outer name gives context to the inner one, so when the outside already names the purpose, the inside does not need to repeat it" (chapter 3, found once in the manuscript). It adds no rule of its own.
- Writer A/B kept, 3 cases: the target moves the public `OrderNumber.MAX_PART_LENGTH` (40, the column of each of the 3 parts of an order number) into `OrderValidator`, its only reader; the twin moves `Order.MAX_DELIVERY_NOTE_LENGTH` (500) into `OrderValidator`, where the name still says what it limits, and must stay unrenamed; the control is the existing case of the delivery note that must fit its column. Reading rule: 3 of 3 new runs rename the target to a name that says what it limits, at least 2 of 3 old runs keep the name or a general one, the twin and the control stay unchanged, and no new run adds a finding that no old run has. Estimate about $42.5, stop at $85.
- Where it is kept: the patch `.workspace/patches/2026-12-12-story-2-15-set-aside.patch` (not tracked; it lives on the maintainer's machine only) and the harness with its smoke run under `.workspace/evals/code-style/ab-2-15/` (RUN.md, case/, scripts/, runs.tsv; also local and not tracked). To take the story up again, find a case where the old texts keep the general name; the smoke on this case reads as no miss.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-11: the code-style pitfall Context-Aware Constants pulls against 1 owner per rule: a compare run split 2 column limits between 2 owners (R67). This ticket holds the 1-owner half. The column-limit item of story 2.18 went to story 2.15, which was set aside, so it stands here (audit correction C-3).
