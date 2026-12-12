---
id: 12
type: story
title: "Design: word the stored-name check as a fact and point to the project's conventions"
parent: epic-release-0-80-0
after: []
refined: true
hitl: false
risk: low
---

# Design: word the stored-name check as a fact and point to the project's conventions

## Description

The design check `renamed-field-has-stored-name` states the fact that the old name of a renamed field is stored and that the rename changes what old data reads, and points to the project's conventions on renames of stored names. The plugin adds no rule of its own on such a rename: whether a rename of a stored name needs a step that keeps old data readable is a project convention, because the book does not treat the concern. Rank 3 of D407.

## Requirements

- **REQ-01 — The fact:** WHEN the design check reports `renamed-field-has-stored-name`, its message shall state that the old name is a stored name and that the rename changes what data already stored or sent under the old name reads.
- **REQ-02 — The project's conventions:** The message and its entry in `design-checks.md` shall direct the designer to the project's conventions on renames of stored names, and shall ask for no compatibility step, mapping or data migration as a rule of the plugin.
- **REQ-03 — No invitation to set it aside:** The message shall not word the stored name as a possibility, such as "may be a stored or wire name".

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.
- Must not change: the detection of the check, its code, its case kind `recheck`, and any other rule of the text or the scripts that this ticket does not name.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-03 | A renamed field whose old name stands quoted in a test file, or as a key in a resource file | The message names the old name as a stored name and the change of what old data reads | `design-stored-names.test.mjs` |
| REQ-02 | The message and the entry in `design-checks.md` | Both point to the project's conventions on renames of stored names and ask for no step of their own | Read of the 2 texts; checklist |

Verify: the tests of the stored-name check pin the new message, and the checklist is clean.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D407
- ruling — the ruling of 2026-12-12 on story 2.12 and the rules on authority, waiting in `.workspace/rulings-pending/2026-12-11-release-0-80-0.md` to move into the decisions record

## Notes

- Decision: 2026-12-07 — D409: this ticket waits on the close of the team-setup initiative, and its order is the ranked order of D407.
- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
- 2026-12-12 decision: the story adds no rule to the plugin; whether a rename of a stored name needs a compatibility step is a project convention; the plugin only words its stored-name check as the fact that the name is stored and that a rename changes what old data reads, and points to the project's conventions. The title changes from "Design: no rename of a stored field or a config key without a compatibility step" to this scope, and the file name follows the title, as BMad names a ticket file. The wording A/B and the design-case run of the old scope fall away, because the story changes no decision of the designer that a run could measure beyond the message text.
- 2026-12-12 outcome: done, at no model cost. The message of `renamed-field-has-stored-name` in `StoredNames.mjs` and its entry in `design-checks.md` state the fact and point to the project's conventions; the 3 assertions of `design-stored-names.test.mjs` pin the new message.
