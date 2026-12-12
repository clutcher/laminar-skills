---
id: 13
type: story
title: "Review: lines changed only by an inline, a rename or an extract stay outside the change"
parent: epic-release-0-80-0
after: []
refined: true
hitl: false
risk: medium
---

# Review: lines changed only by an inline, a rename or an extract stay outside the change

## Description

A line that the change only inlines, renames or extracts is read as outside the change, as a call that only moved already is. Touches the wording of the refuter and the verifier. Rank 4 of D407.

## Requirements

- **REQ-01 — Outside the change:** WHEN a line is changed only by an inline, a rename or an extract, the refuter and verifier shall read it as outside the change.
- **REQ-02 — Held findings:** A line changed in meaning shall stay inside the change.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.
- Must not change: any other rule of the text or the script that this ticket does not name.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | Stored findings on lines changed only by an inline, a rename or an extract | They are refuted as outside the change | Wording A/B of the refuter and the verifier |
| REQ-02 | The control findings on lines changed in meaning | They are kept | Wording A/B controls |

Verify: The wording A/B of the refuter and the verifier passes with its controls.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D407

## Notes

- Decision: 2026-12-07 — D409: this ticket waits on the close of the team-setup initiative, and its order is the ranked order of D407.
- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
- 2026-12-12 diagnosis, at no model cost, on the stored closing review of the reference case: neither a script fix nor a wording fix moves the 4 target items, so nothing is built and the story waits for a ruling. The closing review passed `--kind-base` at the merge base of the branch, as the review skill asks, and the merge reads the changed lines since that revision. Against it, 3 targets stand in files that an earlier round of the same branch created, and the 4th is a method that the branch created by an extract, so the rules of the skill that a finding on a line an earlier round changed stays in the change, and that a finding on a created method is in the change, mark all 4 in the change. Against the start of the measured design run, the targets differ: 1 line set only inlines 2 locals, 1 only renames a local, 1 renames a call and changes its arguments, which is a change of meaning, and 1 is an extracted method, which the merge marks as created. A script can tell the inline and the rename of a local on a pair of lines, as the receiver-only rule tells a moved call, but only where the kind base is the start of the run; a refuter or verifier sentence that reads such lines as outside the change would contradict the kind-base rule. The question for the decider: which revision the closing review of a one-shot run takes as its kind base; where it is the start of the run, the fix is a script beside `ReceiverOnlyLines.mjs` for the inline and the rename of a local, gated by a $0 re-merge.
- Decision: 2026-12-12 — done with no change of the plugin. The closing review of a design run keeps the branch merge base as its kind base, because a reviewer of the pull request sees the whole branch and the design skill promises that the later review finds nothing; a base from the start of the design run would hide findings that the pull request review raises. A script for lines changed only by an inline or a rename moves no target at the merge base, and a refuter or verifier sentence would contradict the kind-base rule. Where a grade should set apart such lines, the one-shot grader does it, as backlog story 130, because it changes nothing that ships.
