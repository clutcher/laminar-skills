---
id: 13
type: story
title: "The records review of the decisions record"
parent: epic-test-evaluate-fix
covers: [E09-REQ-39]
invariants: [INV-12]
after: [19]
refined: false
hitl: true
risk: medium
---

# The records review of the decisions record

## Description

The decisions record is over its cap of 100 entries, so the records review of the skill run-checklist runs on it: the script steps at no model cost, 3 Opus readers, and the apply step, until the check of the record reports no over-cap entry count.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, THEN the run shall not start.
- **E09-REQ-39 — Records review:** WHEN the decisions record is over its cap of entries, the records review of `.claude/skills/run-checklist/references/records-review.md` shall run, on the go of the maintainer for its Opus readers, and the record shall be under its cap after its apply step.

## Invariants & Boundaries

- Binding invariants: `INV-12`
- Must not change: a ruling in force; the records of the initiative cite D474 to D495, so none of them is dropped.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-39 | The decisions record before and after | Under its cap of 100 entries, every cited id kept | `decisions.py check` and `list` |
| E09-REQ-39 | The 3 reader reports | A class and a reason for each entry | Read |

Verify: Done when the script steps of the review are written to their report, each reader report is read, the apply step ran with the go of the maintainer, and the check of the decisions record reports the record under its cap with every cited id kept.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md
- source — .claude/skills/run-checklist/references/records-review.md, D413
- source — .claude/rules/session-work.md, section 3

## Notes

- The Opus readers of the review need the go of the person who runs the session (INV-12); the script steps cost $0.
- Each reader is a subagent of kind review on Opus, by session-work.md, section 1; the main session never edits the record itself.
- The review runs before story 10.12 so the branch lands with a record under its cap.
- Replanned: 2026-12-18 — the story stays for the smaller engine (D498, D501, D503 and D508 to D511); its text changes only where the requirements of its epic changed.
- Dropped: 2026-12-23 — the record holds 94 entries under its cap of 100 after the merge of the records (ids from D474 to D495 merged), so the need of this story is gone.
