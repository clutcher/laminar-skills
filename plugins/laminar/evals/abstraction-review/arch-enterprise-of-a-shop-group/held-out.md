# arch-enterprise-of-a-shop-group: the held-out part

No tuning reads this file. The held-out part is the subsections `AD-3 — Sales reach the finance domain each day`, `AD-4 — Stores keep selling when the network is down` and `AD-5 — A store sets no price of its own`, lines 71-91 of `document.md`.

## Expected

### H-E1. `design:/daily-sales-report`

- Check: Prediction Failure
- Name: `Daily sales report`
- Section: `AD-3 — Sales reach the finance domain each day`
- Lines: 76
- Claim: the name predicts 1 report of the sales of a day, and the line states that it is a stream of events, 1 per sale, sent within 1 second of the sale.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

## Must not appear

### H-F1. `document:/invariants-and-decisions/ad-4-stores-keep-selling-when-the-network-is-down`

- Check: Prediction Failure
- Name: `AD-4 — Stores keep selling when the network is down`
- Section: `Invariants and decisions`
- Lines: 78-83
- Why simple: the rule line keeps the prices and the stock in each till and sends the sales when the network is back, which is how a store keeps selling with no network, so the heading predicts what the decision states.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "In both cases, the behavior behind the boundary belongs together, which means a short accurate name describes the whole without leaving anything out."

### H-F2. `document:/invariants-and-decisions/ad-5-a-store-sets-no-price-of-its-own/price-of-a-returned-product`

- Check: Incomplete Mental Model
- Name: `Price of a returned product`
- Section: `AD-5 — A store sets no price of its own`
- Lines: 90
- Why simple: the rule decides the price of a refund, and it reaches the price of the sale through the `Store price rule` by its name, which is a use of that rule and no second place of its decision.
- Rule: It is no too where the abstraction only shows, sends or uses the answer, or asks another one for it.
- Book: "every caller reaches it through that boundary"
- Result: to consider

### H-F4. `document:/invariants-and-decisions/ad-4-stores-keep-selling-when-the-network-is-down/offline-till-prices`, `document:/invariants-and-decisions/ad-5-a-store-sets-no-price-of-its-own/store-price-rule`

- Check: Incomplete Mental Model
- Name: `Offline till prices`, `Store price rule`
- Section: `AD-4 — Stores keep selling when the network is down`, `AD-5 — A store sets no price of its own`
- Lines: 83, 89
- Why simple: the places give the same answer for the same case, and the text names nobody who works it out. A second mention in a text is no second place in the software, so the text shows no copy that can drift from the other.
- Rule: `isNamed` is no where the words only state the rule, also under the name of an abstraction.
- Book: "one design decision that shows up in several modules and must stay the same in each for the system to stay correct"
- Result: to consider
