---
id: 177
type: story
title: "Review everything the plugin ships so that general rules stand apart from low-level code rules"
parent: backlog
after: []
refined: false
hitl: true
risk: medium
---

# Review everything the plugin ships so that general rules stand apart from low-level code rules

## Description

Rules on code constructs fail on the next construct and pull a review the wrong way on other code (authority.md sections 4, 5, 7, 12 and 13, and D438). D438 applied this only to the texts on invented domain types. This ticket reviews the rest of what the plugin ships and gives each rule 1 home, in an inventory at $0, so the general texts hold no low-level code rule. It changes no shipped text; the changes become tickets of their own.

The scope is the agent bodies, the skills code-style, design, review and check-conventions with their reference files, the checks in the design scripts that decide by a code shape, and the expected lines of the eval cases.

## Requirements

- **REQ-01 — Inventory at $0:** the story shall list every rule in scope in 1 row, at no model cost.
- **REQ-02 — One home:** each row shall give the rule 1 home: a direction of the book, a convention of a language or a framework, a convention of a project, a format or a procedure of the tool, or no root.
- **REQ-03 — Book direction:** a rule with the home of a direction of the book shall name the cognitive failure, or the correctness or performance reason, through which it is asked.
- **REQ-04 — General question:** a rule on the level of a code shape shall state the general question it stands for and whether another text already asks that question.
- **REQ-05 — No root:** a rule with no root shall be marked for removal or for a question to the book's author.
- **REQ-06 — Author's rulings:** a rule narrower than the book that the book's author ruled shall be listed with its decision and go back to the author, and shall never be removed silently.
- **REQ-07 — Mechanical checks:** a mechanical check that only finds a place for a judge to read shall be listed with what it decides and shall not count as a low-level rule by itself.
- **REQ-08 — Maintainer rules first:** the maintainer shall rule on the inventory before any text changes.
- **REQ-09 — Changes as tickets:** each change shall become a ticket of its own, in a small set that test-agent-wording and the suites can prove.
- **REQ-10 — No shipped text:** this story shall change no shipped text.

## Invariants & Boundaries

- Must not change: the book; a book example is an example and no rule, and a book pattern stays as an illustration of its failure.
- Must not change: the language conventions files, which are a legitimate home for code-level rules; the aim is the separation and not the removal of every concrete rule.
- Not required: the stories 2.32 and 2.34 of the epic release 0.80.0 wait for this story.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-07 | The files in scope | 1 row per rule with its home, and the questions and decisions where they apply | Read of the inventory |
| REQ-08 | The inventory | The maintainer's ruling on each row, recorded | Read of the record |
| REQ-09, REQ-10 | The follow-up tickets and `git diff` | Tickets filed, and no file under `plugins/` changed by this story | `tickets.py status` and `git diff` |

Verify: Done when every rule in scope has 1 row with its home, the maintainer has ruled on the inventory, and the follow-up tickets are filed.

## References

- parent — _bmad-output/backlog/backlog.md
- source — .claude/rules/authority.md, sections 4, 5, 7, 12 and 13
- source — docs/records/decisions.md, D438
- related — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-writers-the-design-and-the-review-catch-a-second-type-of-1.md, story 2.32
- related — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-the-design-asks-the-2-detection-questions-of-the-book-of-a-s.md, story 2.34
- related — _bmad-output/backlog/story-resolve-the-15-conflicts-of-the-maintainer-rules-that-the-br.md, ticket 123, and ticket 124, the conflicts of the maintainer rules and of the consistency check
- related — _bmad-output/backlog/story-design-candidates-that-wait-on-a-measure.md, ticket 148, which names a lowest-level rule eval
- related — _bmad-output/backlog/story-a-redo-of-the-conventions-architecture.md, ticket 84
- related — _bmad-output/backlog/story-a-public-convention-pack-and-when-code-style-loads.md, ticket 85
- related — _bmad-output/backlog/story-code-style-dedup-and-the-type-for-values.md, ticket 90
- related — _bmad-output/backlog/story-a-standing-contradiction-and-glossary-audit.md, ticket 92
- related — _bmad-output/backlog/story-code-style-rules-decided-on-the-design-model.md, ticket 63
- related — _bmad-output/backlog/story-a-code-style-rule-on-libraries.md, ticket 78
- background — .workspace/projects/<project>/notes/2026-12-16-second-type-and-schema/, analysis.md

## Notes

- 2026-12-16: filed by the maintainer's ruling in the backlog, not in a release epic. Stories 2.32 and 2.34 are related and do not wait for it.
- Overlap, read at $0 and kept as separate tickets: ticket 84 redoes the structure of the conventions (rules as data with tiers, natural size, limits), which may use the home column of this inventory; ticket 85 adds a convention pack and a load trigger; ticket 90 dedups repeated code-style sentences and counts types for values; ticket 92 makes the audit of contradictions and glossary use a standing audit; ticket 63 lists the code-style rules a script could decide; ticket 78 adds a rule on libraries. None asks for the home of each rule or for the level of a rule, so none is folded; the first step reads them again before the inventory and folds a ticket only where its rows are the same rows.
- Tickets filed since: 123 and 124 resolve the conflicts that the consistency check found, and ticket 148 holds a lowest-level rule eval among its candidates; none sorts the rules by level, so none is folded.
- The maintainer skills audit-agent-bodies and check-consistency stay as they are: the first audits the bodies against the rules and the book, and the second finds texts that pull 1 shape in opposite directions; neither sorts the rules by level.
- Background documents: they stand only in the main checkout of the person who runs the session, not in a worktree or a new clone, so ask that person for the path; read README.md of that folder first. They are background on 1 real case, so an eval case is written fresh in a shop domain and takes no code, name or sentence from them, and a shape seen there is never a rule.
