# arch-epic-of-wool-shop-yarn-boxes

- Template: `arch-epic`
- Document: `document.md`
- Held-out part: the sections `Story seam contracts` and `Data schema and migrations`, lines 47-79 of `document.md`. No tuning reads this file or these lines of the document.

## Expected

### H-E1. `document:/story-seam-contracts/subscription-service`

- Check: Unnamed Part Failure
- Name: `Subscription service`
- Section: `Story seam contracts`
- Lines: 51-57
- Claim: starting, pausing and ending are what the service does. The table and the cache are both for the storage of the subscriptions, which no name in the list says.
- Details: `design:/subscriptions-table`, `design:/subscriber-cache`
- Missing part: the storage of the subscriptions
- Rule: Several lines become 1 part where they are pieces, ways or kinds of the same thing, and the reader must find the word for that thing.
- Book: "The name predicts the parts, but the details belong to a part it never names"

## Must not appear

### H-F1. `document:/story-seam-contracts/prepayment`

- Check: Unnamed Part Failure
- Name: `Prepayment`
- Section: `Story seam contracts`
- Lines: 59-65
- Why simple: the amount, the payment deadline and the bank reference are each a property of the prepayment, and the name of the list says the prepayment.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"

### H-F2. `document:/data-schema-and-migrations/yarn-record`

- Check: Unnamed Part Failure
- Name: `Yarn record`
- Section: `Data schema and migrations`
- Lines: 71-78
- Why simple: the fibre, the colour, the thickness and the washing temperature are each a property of the yarn itself, so all 4 fit that choice in the same way.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "extraction should stop once every operation is already a part of what the name describes"
