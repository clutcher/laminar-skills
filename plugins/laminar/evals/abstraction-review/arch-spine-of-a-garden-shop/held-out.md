# arch-spine-of-a-garden-shop: the held-out part

No tuning reads this file. The held-out part is the section `Contract index`, lines 103-112 of `document.md`.

## Expected

### H-E1. `design:/stock-level-changed`

- Check: Prediction Failure
- Name: `Stock level changed`
- Section: `Contract index`
- Lines: 108, 111
- Claim: the name predicts an event that is sent when the stock of a product changes, and the list item at line 111 states that the Catalog Service sends it each time a customer opens a product page, with the number of page views of the day. Line 108 is the place of the event in the table of the contracts.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

## Must not appear

### H-F1. `design:/order-placed`

- Check: Prediction Failure
- Name: `Order placed`
- Section: `Contract index`
- Lines: 107, 110
- Why simple: the list item at line 110 states that the event is sent once after an order is created, with the order and its lines, which is what the name predicts. Line 107 is the place of the event in the table of the contracts.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."
