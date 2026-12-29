# arch-spine-of-a-fabric-shop

- Template: `arch-spine`
- Document: `document.md`
- Held-out part: the section `Structural seed and operations`, lines 150-156 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `document:/invariants-and-decisions/ad-2-the-price-of-a-large-order-at-a-mill`

- Check: Leaked Details
- Name: `AD-2 — The price of a large order at a mill`
- Section: `Invariants and decisions`
- Lines: 49, 53
- Claim: from which length an order gets a lower price, and how much lower, is a rule of the business. The Mill Gateway decides it, and the table of the parts says that the gateway only turns an order into the form of a mill. The Order Service holds the rules of the price and does not know this one.
- Book: "only translate, never decide"
- Maintainer: not confirmed yet

### E2. `design:/order-service`

- Check: Fail Fast
- Name: `thank you, we cut your fabric today`
- Section: `Place an order`
- Lines: 77-78
- Claim: the length was not reserved, so the Order Service creates no order and nobody cuts the fabric. The customer still reads that the shop cuts it today.
- Book: "gives results that look right but are wrong"
- Maintainer: not confirmed yet

### E3. `design:/web-shop`

- Check: Looped I/O
- Name: `GET /fabrics/{code}/price`
- Section: `Show a page of fabrics`
- Lines: 104-106
- Claim: the page sends 30 requests to the Fabric Service, 1 for each fabric. All prices stand in 1 table of that service, so 1 request with the 30 codes gives the same data. That the requests run at the same time does not change their number.
- Book: "a loop issues one I/O operation per item when a single batch operation would process all items at once"
- Maintainer: not confirmed yet

### E4. `design:/fabricavailability`

- Check: Unnamed Part Failure
- Name: `FabricAvailability`
- Section: `Contract index`
- Lines: 128-136
- Claim: in store, woven to order and sold out each say whether a customer can get the fabric. The last value says how the answer of the mill looked, which belongs to the exchange with the mill.
- Details: `design:/fabricavailability/missing-in-the-answer`
- Missing part: the answer of the mill
- Book: "The name predicts the parts, but the details belong to a part it never names"
- Maintainer: not confirmed yet

## Must not appear

### F1. `document:/invariants-and-decisions/ad-1-what-can-be-cut-from-a-roll`

- Check: Leaked Details
- Name: `AD-1 — What can be cut from a roll`
- Section: `Invariants and decisions`
- Lines: 43, 47
- Why simple: the Fabric Service, which keeps the rolls, decides the rule. The Web shop only shows the answer.
- Book: "So a business rule has one home and cannot appear again in the controllers or repositories"
- Maintainer: not confirmed yet

### F2. `document:/invariants-and-decisions/ad-3-the-words-of-the-mills`

- Check: Leaked Details
- Name: `AD-3 — The words of the mills`
- Section: `Invariants and decisions`
- Lines: 55, 59
- Why simple: the gateway turns the word of a mill into the word of the shop, by a table that another part keeps. That is translation, which is the work of a gateway.
- Book: "only translate, never decide"
- Maintainer: not confirmed yet

### F3. `design:/fabric-service`

- Check: Fail Fast
- Name: `there is no sample of this fabric today`
- Section: `Order a sample`
- Lines: 91-92
- Why simple: the customer learns that there is no sample, so the answer says what is true.
- Book: "gives results that look right but are wrong"
- Maintainer: not confirmed yet

### F4. `design:/price-list-import`

- Check: Looped I/O
- Name: `Price list import`
- Section: `Import a price list`
- Lines: 112
- Why simple: the work on each row stays inside the import. The file is read once, and all prices go out in 1 request.
- Book: "replace N individual queries with one query that returns the same data"
- Maintainer: not confirmed yet

### F5. `design:/fabricwashing`

- Check: Unnamed Part Failure
- Name: `FabricWashing`
- Section: `Contract index`
- Lines: 140-146
- Why simple: each value answers how the fabric is washed. The last one says that the shop does not know it, which is an answer to the same question and says nothing of another system.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"
- Maintainer: not confirmed yet

### F6. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of a result on an Unnamed Part Failure gives, is the 1 exception.
