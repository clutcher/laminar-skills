# api-design-of-a-bicycle-workshop

- Template: `api-design`
- Document: `document.md`
- Held-out part: the section `Contract testing and sandbox`, lines 195-223 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `design:/get-v1-receipts-number`

- Check: Unnamed Part Failure
- Name: `GET /v1/receipts/{number}`
- Section: `Receipts`
- Lines: 37-49
- Claim: the number, the repair and the total are each a part of the receipt. The brand, the last digits and the last month belong to the card that the customer paid with, and the body has no name for the card itself. The day of the payment and the 3 fields of the card also belong together to the payment, which has no name in the body either. Both groups are right: the card alone, or the payment with its day and its card.
- Details: `design:/get-v1-receipts-number/cardbrand`, `design:/get-v1-receipts-number/cardlastdigits`, `design:/get-v1-receipts-number/cardexpireson`
- Details: `design:/get-v1-receipts-number/paidon`, `design:/get-v1-receipts-number/cardbrand`, `design:/get-v1-receipts-number/cardlastdigits`, `design:/get-v1-receipts-number/cardexpireson`
- Missing part: the card that the customer paid with, or the payment
- Book: "The name predicts the parts, but the details belong to a part it never names"
- Maintainer: not confirmed yet

### E2. `design:/booking`

- Check: Unnamed Part Failure
- Name: `Booking`
- Section: `Bookings and repairs`
- Lines: 125-146
- Claim: the id, the day, the work and the state are each a part of the booking. The street, the house number, the postcode and the town are together 1 address, where the van fetches the bicycle, and the schema has no name for it.
- Details: `design:/booking/street`, `design:/booking/housenumber`, `design:/booking/postcode`, `design:/booking/town`
- Missing part: the address where the van fetches the bicycle
- Book: "The name predicts the parts, but the details belong to a part it never names"
- Maintainer: not confirmed yet

### E3. `design:/repairstate`

- Check: Unnamed Part Failure
- Name: `RepairState`
- Section: `Bookings and repairs`
- Lines: 163-166
- Claim: waiting, in work and ready each say how far the work on the bicycle is. Whether the invoice is paid is a state of the invoice, so this value belongs to another part.
- Details: `design:/repairstate/invoice-unpaid`
- Missing part: the state of the invoice
- Book: "The name predicts the parts, but the details belong to a part it never names"
- Maintainer: not confirmed yet

### E4. `design:/post-v1-repairs-id-pickup-messages`

- Check: Fail Fast
- Name: `The customer was told`
- Section: `Bookings and repairs`
- Lines: 122
- Claim: the answer 200 says that the customer was told, and the API gives it also where the message was refused. The program that called then takes the customer as told, and nobody comes for the bicycle.
- Book: "gives results that look right but are wrong"
- Maintainer: not confirmed yet

### E5. `design:/phone-app`

- Check: Looped I/O
- Name: `GET /v1/repairs?ids=`
- Section: `Consumers and use cases`
- Lines: 23
- Claim: the app sends 1 request for each repair, up to 60 for 1 list. The same endpoint takes up to 100 ids in 1 request, as the contract says.
- Book: "when a batch endpoint would return the same data in one request"
- Maintainer: not confirmed yet

## Must not appear

### F1. `design:/get-v1-offers-number`

- Check: Unnamed Part Failure
- Name: `GET /v1/offers/{number}`
- Section: `Offers`
- Lines: 57-65
- Why simple: the number, the repair, the total, the last day and the note each say something of the offer itself. The id of the repair only says what the offer is for.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"
- Maintainer: not confirmed yet

### F2. `design:/branchaddress`

- Check: Unnamed Part Failure
- Name: `BranchAddress`
- Section: `Bookings and repairs`
- Lines: 167-178
- Why simple: the 4 fields are the same as the loose fields of the booking, but here the schema is the address, and each field is a part of it.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"
- Maintainer: not confirmed yet

### F3. `design:/bookingstate`

- Check: Unnamed Part Failure
- Name: `BookingState`
- Section: `Bookings and repairs`
- Lines: 147-150
- Why simple: requested, confirmed, cancelled and missed each say what became of the booking, so all 4 answer the same question. That 2 of them end a booking badly changes nothing.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"
- Maintainer: not confirmed yet

### F4. `design:/get-v1-bookings`

- Check: Fail Fast
- Name: `The key gets all bookings of its branch on that day, and an empty list where nobody booked`
- Section: `Bookings and repairs`
- Lines: 91
- Why simple: a day with no booking is no failure, and the empty list is the true answer to the question for the bookings of the branch on that day.
- Book: "the practitioner defined the operation so that the edge case became normal behavior"
- Maintainer: not confirmed yet

### F5. `design:/wall-screen`

- Check: Looped I/O
- Name: `GET /v1/bookings?day=`
- Section: `Consumers and use cases`
- Lines: 24
- Why simple: the request repeats over time and not over items, and each request brings all bookings of the branch on that day.
- Book: "a loop issues one I/O operation per item when a single batch operation would process all items at once"
- Maintainer: not confirmed yet

### F6. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of a result on an Unnamed Part Failure gives, is the 1 exception.
