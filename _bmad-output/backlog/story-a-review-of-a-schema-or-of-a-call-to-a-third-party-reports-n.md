---
id: 233
type: story
title: "A review of a schema or of a call to a third party reports nothing that the design guide tells a writer to do"
after: []
refined: false
hitl: true
risk: medium
---

# A review of a schema or of a call to a third party reports nothing that the design guide tells a writer to do

## Description

A writer who follows the design guide and the skills code-style and design gets no defect for it from the code review. Today the text of 4 judges allows one in 4 places:

- R1: a schema field named for what comes back, such as `order(number)`, read as a method with no verb.
- R2: the cases of a thing held as values in 1 schema type, read as Exclude Illegal States.
- R3: a type named for a use or for the answer of a call, read as holding the details of another thing.
- R4: single requests to a third party that offers no request for many items, behind an own operation for many items, read as Looped I/O.

This comes from reading the texts. No judge ran.

## Requirements

The bodies stand under `plugins/laminar/agents/review/`.

- **REQ-01 — Schema field named for what comes back:** WHEN a field of a schema type holds data, the query type included, with or without arguments, the method judge shall report no Prediction Failure for a name for what comes back, on the field or on the method that a framework binds to it.
  - Body: `simplicity/judge-method.md`, the verb rule of its Review conventions.
  - Stays a finding: a mutation named by a noun; a field whose name says something else than what comes back; each verb-first line on ordinary code.
- **REQ-02 — Cases of a thing in a schema:** WHEN a type of an API schema holds the cases of a thing as values with the fields of each case, the prevention judge shall report no Exclude Illegal States on it.
  - Body: `correctness/judge-prevention.md`, the Exclude Illegal States entries of its Review conventions.
  - Stays a finding: a state that a schema holds as free text, because a closed set in a schema is checked; the findings of `payment-fields-of-every-state`, `payment-guard-passed-by-a-public-setter` and `refund-outcome-fields-optional-in-a-python-dataclass`.
- **REQ-03 — Type named for a use:** WHEN a class name says a use or the answer of a call and predicts that the use needs a copied value, the 2 class judges shall report no Unnamed Part Failure for that value.
  - Bodies: `simplicity/judge-class-inner-abstractions.md` (step 4 of How to work and the same words in its Review conventions) and `simplicity/judge-class.md` (the entry on whether a field belongs). The 2 rules entries keep 1 wording.
  - Stays a finding: a type whose name says no use, such as `OrderInfo` with the number and date of an order beside `Order`; the findings of `paid-time-beside-the-payment-transactions` and `partner-answer-copied-into-a-domain-type`. `carrier-scan-of-its-own-beside-a-shipment-with-dimensions` stays clean.
- **REQ-04 — Third party behind an own operation:** WHEN a loop of single requests to a third party that offers no request for many items stands behind an own operation for many items, the 2 performance judges shall report no finding for the loop.
- **REQ-10 — Third party called by the caller itself:** IF a caller loops such single requests outside an own operation for many items, THEN the 2 performance judges shall report a finding that asks for that own operation and asks no change of the third party.
- **REQ-11 — Own service:** WHEN a loop sends single requests to an own service, also one that another repository holds, the 2 performance judges shall keep the finding.
  - Bodies for REQ-04, REQ-10 and REQ-11: `performance/judge-io-paths.md` and `performance/judge-abstraction.md`, the same sentence in both: "Where the other side of the I/O boundary sits outside this repository and offers no batch operation or narrower request, the waste stands."
  - Stays a finding: a third party whose contract offers a request for many items; the findings of `looped-io-through-layers`, `looped-io-in-python`, `looped-io-in-go`, `looped-framework-query`, `looped-outside-cache-library` and `io-added-under-a-loop-above`. The last 2 call another system, so they show whether the new sentence clears too much.
- **REQ-05 — Eval case first:** WHEN a body is about to change, the builder shall write its eval case, in an invented domain, before the new text.
- **REQ-06 — Wording test:** WHEN a body changes, the builder shall follow the skill `test-agent-wording` and `.claude/rules/agent-bodies.md`.
- **REQ-07 — Price and go:** IF a paid A/B has no stated price and no go of the person who runs the session, THEN the builder shall not start it.
- **REQ-08 — After the switch:** IF the code review has not switched to the new engine, THEN the builder shall change no judge body for this ticket.
- **REQ-09 — Split judge:** IF a judge is by then split by its failures, THEN the builder shall put its change into the new questions instead of the body.

## Invariants & Boundaries

- Must not change: each finding named under "Stays a finding".
- An exception stands inside the rules entry that it limits, and no rules entry holds invented code.

## Verification

The names in the middle column are invented examples for new cases. The named existing cases stand under `plugins/laminar/evals/review/`.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 clean | A toy shop schema whose change adds `order(number: ID!): Order` under `Query` and `price(country: Country!): Price` on `Product`, with the bound resolver methods | No Prediction Failure on any of them | New review case |
| REQ-01 twin | The same with a mutation `orderCancellation(number: ID!)` | Prediction Failure on it | New review case |
| REQ-02 clean | A hat shop schema with `type Payment { state: PaymentState! transactionId: ID refusalReason: RefusalReason }` and the result of a change with an outcome and a reason of refusal | No Exclude Illegal States on either type | New review case |
| REQ-03 clean | A flower shop REST answer `DeliverySheet` with the address, time and amount to collect, beside `Delivery` and `Order` with the same values | No Unnamed Part Failure from either class judge | New review case |
| REQ-03 twin | `OrderInfo` with the number and date of an order beside `Order` | Unnamed Part Failure | New review case |
| REQ-04 clean | A hat shop asks a carrier for the state of 40 parcels in 1 own operation for many parcels, and the carrier contract in the repository takes 1 parcel number for each request | No Looped I/O | New review case |
| REQ-10 | The same carrier, called in a loop by the caller itself, with no own operation for many parcels | Looped I/O whose fix names the own operation for many parcels | New review case |
| REQ-11 | The hat shop asks for 40 customers in a loop from its own customer service in another repository, which takes 1 customer number for each request | Looped I/O | New review case |
| REQ-04 twin | A carrier contract that also offers a request for many numbers | Looped I/O | New review case |

Each A/B runs the target lines at 12 calls in each arm and the controls at 6, once for each changed body. A change that clears a finding also needs a positive control through the refuter at 12 calls in each arm, by section 5 of `test-agent-wording`.

Verify: Done when each of REQ-01 to REQ-04, REQ-10 and REQ-11 has its eval case, and each changed body has an A/B record that shows the clean cases raising nothing and the named findings staying, or a ruling says that the body stays.

## References

- source — docs/records/decisions.md, D525 (aa) to (dd), D107 and D439
- context — .claude/skills/test-agent-wording/SKILL.md
- context — .claude/rules/agent-bodies.md
- related — backlog 182, the method judge misses a name with no verb, which touches the noun twin of REQ-01

## Notes

- Decision: 2026-12-27 — the work starts after the code review has switched to the new engine (epic code-review-moves of `_bmad-output/.archive/initiative-code-review-on-the-new-engine`). The move is proved by messages and reports that stay equal to the stored runs, and a new body text would mix 2 causes of a difference.
- Decision: 2026-12-27 — where a judge is split by its failures (epic split-judges-by-failure), the change goes into the new questions.
- Rulings behind the requirements, as they stand for this ticket:
  - D525 (aa) and D107: the fields of `Query` are data and no methods, so no verb is asked of them, also where a field takes an input. `naming.md`, section 3, of code-style says the same of each schema type that holds data, and lets the method that a framework binds to a field keep its name.
  - D525 (bb) and D439: a type for each case is asked only where a compiler checks it, and no compiler does so in a schema. The book: "This works only when the language lets each valid case have its own type."
  - REQ-03 rests on the book, and no ruling on this pair is known: "`PlaceOrderRequest` carries the data needed to place an order", so a class can be named for a use.
  - D525 (dd): single requests in a loop to own code are a finding, because the service can be redesigned to take many items. Where the API is somebody else's and cannot be changed, they pass where they stand behind an own operation that takes many items. For this ticket, own code includes a service that another repository holds, and a finding on a third party asks for the own operation and asks no change of the other side. The book: waste is "extra data movement that a known alternative avoids".
- Decision: 2026-12-27 — no judge gets a rule on a source that is only logged, because the answer depends on what is failing, and `export-written-without-a-failed-price-source` keeps its expectation (D525 (cc)).
- Decision: 2026-12-27 — the risk is medium: each change adds an exception, and a wide one hides a true finding.
- Draft texts, which no run has tested:
  - REQ-01, after the sentence on a name that the language or a framework fixes: "A field of a schema type that holds data, the query type too, is no method, so a name for what comes back is no finding there, also where it takes arguments, and neither is the same name on the method that a framework binds to that field."
  - REQ-02, at the end of the entry on a state that holds a forbidden field: "This holds unless the type stands in an API schema, because no compiler checks there which fields fit together, and the owner behind the schema refuses the wrong mix." The entry before it is read alone too: add the clause there only where the A/B still raises the finding.
  - REQ-03, after the sentence on a value that the class copies from a thing it holds or relates to: "This holds unless the class name says a use or the answer of a call and predicts that the use needs this value, because the value is then a part of what the name describes."
  - REQ-04, REQ-10 and REQ-11, in place of the present sentence: "Where the other side of the I/O boundary belongs to a third party that offers no request for many items, a loop of single requests to it is no finding where it stands behind an own operation for many items. Elsewhere the finding asks for that own operation and asks no change of the third party. On an own service, also one in another repository, the waste stands." The section When to report of `judge-io-paths.md` says that with no batch form to name there is no finding, so check that the own operation for many items counts there as that form.
- REQ-01: look first at `GraphQLMethodFinder.mjs`, which gives each schema field with arguments to the method judge. The body can stay the only change, because the judge must still compare the name with what comes back. The base code of `returned-case-added-at-one-service`, `shipment-schema-says-parcel-with-a-named-carrier` and `availability-schema-with-misnamed-additions` holds such queries, but no line of these cases names them.
- Open question: does the prevention judge raise a refusal that the result of a change tells and that no log line records? `judge-prevention.md` clears a caught failure only where the method logs it, and no eval case shows what the judge does with a failure that the answer tells and that is not logged. `correctness.md`, section 10, of code-style asks that the refusal of 1 item stands with its reason in the result of the change, and names no log line for it. An eval case comes first, such as 10 items of which 2 are refused and named in the result, and the entry on the 1 handler changes only where the judge raises it.
- hitl: a person gives the go for each paid A/B and rules on the open question.
