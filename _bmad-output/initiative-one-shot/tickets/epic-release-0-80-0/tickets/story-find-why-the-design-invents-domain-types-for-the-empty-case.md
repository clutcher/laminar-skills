---
id: 19
type: story
title: "Find why the design invents domain types for the empty case of a field"
parent: epic-release-0-80-0
after: []
refined: false
hitl: true
risk: medium
---

# Find why the design invents domain types for the empty case of a field

## Description

The design invents domain types that the domain does not hold, such as a type per stage of 1 field that stays empty until a later step of 1 life cycle. The root cause is found: the prevention judge read names that the change itself coined as domain states, and several texts of the plugin pulled 1 shape of code in opposite directions, so each earlier fix held only for the family of texts it touched. The story covers this problem and the texts bound to it: Exclude Illegal States and when a type per state is offered (never ordered), the Enums Over Boolean Flags pitfall, the empty-case pitfall, the wider rule on types that pretend to be domain, and the sentence of section 8 of the naming rules. These are rewritten as 1 coherent set that works from the cognitive failures of the book and from general reasoning about abstractions, never patched with exceptions or built around exact code constructs. The eval suite of the set is designed as part of the story. Other findings of the investigation are backlog tickets, and the shape of a project's own domain stays with the project.

## Requirements

- **REQ-01 — One coherent set:** the plugin shall state its rules on pretend domain types, type per state, boolean flags, the empty case and naming as 1 set.
- **REQ-02 — Follows the book:** the rules of the set shall follow the cognitive failures of the book.
- **REQ-03 — No patch:** the rules of the set shall hold no exception for 1 code construct.
- **REQ-04 — No opposite pull:** no 2 texts of the plugin shall pull 1 shape of code in opposite directions.
- **REQ-05 — Consistency check:** the consistency check shall pass after the last wording change.
- **REQ-06 — Type per state offered:** the texts shall offer a type per state only where a rule needs validation and the type system covers it.
- **REQ-07 — Never ordered:** no text shall order a type per state.
- **REQ-08 — Evidence of a state:** the prevention judge shall take a state from the base code, the task of the change, a contract or a document that the input names.
- **REQ-09 — Added names:** the prevention judge shall not take a name that the change adds as evidence of a state.
- **REQ-10 — Both directions:** the eval suite shall test each rule of the set in both directions, in fictional shop-domain cases.
- **REQ-11 — Wording tests:** each changed agent body and the writer shall pass its wording A/B or design case run before it lands.
- **REQ-12 — Case coverage:** each case of the case table shall have an eval case that tests it in the expected direction.
- **REQ-13 — Out of scope case:** a case without an eval case shall be named out of scope with its backlog ticket.
- **REQ-14 — Fictional cases:** the eval cases shall stay fictional and in a shop domain.
- **REQ-15 — Record:** the decisions record shall hold the rulings of the story and the result of each test.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.
- Must not change: the book, which stays the sole authority; a rule narrower than the book is marked so and belongs to the book's author.
- Out of scope: the setup of a type checker, the check of contract words against the business vocabulary, the design check of a type named as another type plus a state word, a type that holds UI wording, and a type that merges 2 abstractions; each is a backlog ticket.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02, REQ-03, REQ-06, REQ-07 | The rewritten texts | 1 set with no exception clause and no order to split a type | Read by an independent critic |
| REQ-04, REQ-05 | The consistency check after the last wording change | No pair of texts in opposite directions | `check-consistency` |
| REQ-08, REQ-09 | A field set at a later step, with no state field | 1 type is kept and no state is read from an added name | Eval case |
| REQ-10 | A case where 2 states are alternatives and a case where a field is set later | A type per state is offered for the first and 1 type is kept for the second | Eval suite, both directions |
| REQ-11 | Each changed agent body and the writer | Pass | `test-agent-wording` A/B, design case run |
| REQ-12, REQ-13 | Each row of the case table | An eval case that tests the row in the expected direction, or an out-of-scope mark with its backlog ticket | Read of the case table against the eval suite |
| REQ-14 | Each new eval case | A fictional shop-domain case with no word of a real project | Read, and the word check of the checklist |
| REQ-15 | `docs/records/decisions.md` | The rulings and the results are written | Read |

Verify: Done when the maintainer has confirmed the change set, the consistency check and the checklist are clean, each changed agent body and the writer have passed their tests, the eval suite tests each rule in both directions, and the rulings and results stand in the decisions record.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- context — _bmad-output/backlog/tickets.toml, the backlog tickets 112 to 115 filed from this story

## Notes

- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
- 2026-12-10 state of the work: the investigation is done and the root cause is found. The prevention judge read names that the change itself coined as domain states, and several texts pulled 1 shape in opposite directions. The rulings of 2026-12-09 and 2026-12-10 are recorded and wait in `.workspace/rulings-pending/` to move into the decisions record. A coherent change set v4 is being written.
- 2026-12-10 decision: the scope is the invented-domain-type problem and the texts bound to it, as in the description; the book's author ruled that the rules are rewritten as 1 coherent set from the cognitive failures and general reasoning, with no patch and no exception, and that the eval suite is part of the story.
- 2026-12-10 size limits: the agreed raise of the size limits is carried on this branch, an agent body from 10000 to 15000 tokens and a reference or conventions file of the code-style skill from 100 to 150 lines, because cuts made to stay under the limits removed reasoning that the judges and writers needed.
- Next steps: (1) write the change set v4 and give it to an independent critic for review; (2) the maintainer confirms the set; (3) slice the epic into stories from v4; (4) build the eval suite from the stored real material with fictional shop-domain cases; (5) run a baseline on today's wording, first a single shape case of about $2; (6) run the A/B of each changed agent body and of the writer, and a design case run; (7) run the consistency check after the last wording change; (8) run the checklist; (9) open 1 pull request.
- 2026-12-10 state of the work, update: the change set v5 is written and under 2 independent reviews. It holds 8 rules taken from the cognitive failures, and all 6 original pulls are removed. All open questions are ruled: the 2 forms of Exclude Illegal States are ordered, and a business rule that must be enforced comes first; the sealed form is never the default; a copied fact is a finding that the refuter and the verifier may drop where the copy is used and fixes a performance need; an order status with a waiting-for-payment value and a payment time is fine. The person who runs the session gave the go for the A/Bs, with an estimate of about $190, and each run stops at twice its estimate.
- 2026-12-10 case table: every real case of the problem, collected from the stored pull request comments of a year, the transcripts of both repositories and the stored runs, is gathered into 1 table outside the tree, where the words of the projects stay. Each row gives the case, why the current wording produced it (the sentence and its file), the new sentence that fixes it, and the eval case that tests it. The table is the coverage matrix of the eval suite.
- Next steps, replacing the earlier list: (1) the 2 reviews of v5 and their fixes; (2) the case table and the fix table; (3) the maintainer confirms v5; (4) the eval suite from the table, with the existing cases that must hold and new cases for the gaps; (5) the baseline on today's wording, first a single shape case of about $2; (6) the A/Bs of each changed agent body and of the writer; (7) the design case run; (8) the consistency check after the last wording change; (9) the checklist; (10) 1 pull request.
- Backlog tickets filed from this story: 112 type checker setup, 113 contract words against the business vocabulary, 114 design check of a type named as another type plus a state word (waits for labelled cases), 115 UI wording and merged abstractions.
- 2026-12-11 backlog tickets filed from this story, beside 112 to 115: 116 store-query search, 117 prepare-step script for the carrier entry, 118 fragile as a property or a handling value (for the book's author), 119 fixture fault of the case `collection-holder-that-limits-rentals-per-member`, 120 closed set that repeats type names, 121 2 repositories of 1 object, 122 the 2 listing types, 123 the 15 conflicts of the maintainer rules, 124 the 17 conflicts outside the story; the check of names that the change coined extends 113.
- 2026-12-11 state of the work: the 2 reviews of v5, the case table, the eval suite, the A/Bs of the 6 changed bodies and of the writer, the design case run (8 of 8 cases pass) and the independent review of the final diff are done. The fixes of that review are applied: the fixed direction of Exclude Illegal States names 1 closed set first, the type per variant and prevention bodies read the book's payment and the sources of a rule in 1 way, the class judge no longer applies the book's isValid example, the design cases follow the rulings, and the case `holder-of-one-list-named-for-a-business-idea` moves into a shop domain. The review reads no task of the change, so the prevention judge names a task only where the repository holds it.
- Next steps of 2026-12-11, done as the 2026-12-11 outcome below states: (1) the A/Bs of the bodies that the review fixes changed; (2) the rulings and results into the decisions record, in their own commit; (3) the backlog tickets that the rulings name and that are not filed yet; (4) the consistency check after the last wording change; (5) the checklist; (6) 1 pull request, which names the isValid question as waiting for the book's author.
- 2026-12-11 outcome: done. The story shipped as 0.79.2 by pull request 9, not in the 0.80.0 release that its epic names. The gates passed: the 7 review bodies by A/B, the design case run 8 of 8, the writer A/B 6 of 7 with case 7 traced to shapes that both arms write and to review variance, the consistency, audit and diff checks, the checklist and the publish check. The rulings are D438 to D451. The follow-ups are the backlog tickets 112 to 125 and story 2.32 of this epic, filed as backlog 126, which holds the second type of 1 business thing placed as a domain object.
