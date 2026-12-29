# arch-enterprise-of-a-shop-group

- Template: `arch-enterprise`
- Document: `document.md`
- Held-out part: the subsections `AD-3 — Sales reach the finance domain each day`, `AD-4 — Stores keep selling when the network is down` and `AD-5 — A store sets no price of its own` of the section `Invariants and decisions`, lines 71-91 of `document.md`. Their expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `design:/store-stock-feed`

- Check: Prediction Failure
- Name: `Store stock feed`
- Section: `Cross-domain contracts and topology`
- Lines: 42
- Claim: the name predicts a feed of the stock of each store, and the line states that the file holds the sales of the day per product and states that it holds no stock.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### E2. `document:/invariants-and-decisions/ad-2-stores-read-customer-data-only-through-the-customer-api`

- Check: Prediction Failure
- Name: `AD-2 — Stores read customer data only through the Customer API`
- Section: `Invariants and decisions`
- Lines: 65-69
- Claim: the heading of the decision predicts that the stores read the customers only through the Customer API, and its rule line states that each store copies the whole customer table every night and the tills read that copy.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "From this observation emerges a direct link between naming and cognitive load: names do not just describe but create expectations about behavior."

## Must not appear

### F1. `design:/identity`

- Check: Prediction Failure
- Name: `Identity`
- Section: `Shared platform and telemetry`
- Lines: 54
- Why simple: the sign-in of staff and customers, the access tokens and the audit trail of each sign-in all belong to the identity of a person, so the name describes the whole.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "In both cases, the behavior behind the boundary belongs together, which means a short accurate name describes the whole without leaving anything out."

### F2. `design:/price-list`

- Check: Prediction Failure
- Name: `Price list`
- Section: `Cross-domain contracts and topology`
- Lines: 43
- Why simple: the name predicts a list of prices, and the line states that it holds the prices that Wholesale publishes to its buyers each Monday.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### F3. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
