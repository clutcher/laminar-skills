# solution-design-of-instrument-shop-rentals

- Template: `solution-design`
- Document: `document.md`
- Held-out part: the sections from `Work at the counter` to `Rental room`, lines 203-279 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`. The sections `Refunds` and `Technical design` after it belong to the tuned part, as the sections before it do.

## Expected

### E1. `document:/proposed-solution/what-the-customer-pays/rental-contract`

- Check: Unnamed Part Failure
- Name: `Rental contract`
- Section: `What the customer pays`
- Lines: 51-58
- Claim: the weekly price and the school year price are 2 prices, and the price rule only says what each price gives. All 3 are for the prices, which no name in the list says, and the signature stands beside them for something else.
- Details: `document:/proposed-solution/what-the-customer-pays/rental-contract/price-rule`, `design:/weekly-price`, `design:/school-year-price`
- Missing part: the prices
- Rule: Several lines become 1 part where they are pieces, ways or kinds of the same thing, and the reader must find the word for that thing.
- Book: "The name predicts the parts, but the details belong to a part it never names"

### E2. `document:/proposed-solution/return-of-an-instrument/reminder-before-the-return-day`

- Check: Unnamed Part Failure
- Name: `Reminder before the return day`
- Section: `Return of an instrument`
- Lines: 72-79
- Claim: the reminder choice picks 1 of the email, the text message and the letter, so to it all 3 are ways to remind a customer. No name in the list says these ways.
- Details: `design:/email-reminder`, `design:/text-message`, `design:/letter`
- Missing part: the ways to remind
- Rule: Several lines become 1 part where they are pieces, ways or kinds of the same thing, and the reader must find the word for that thing.
- Book: "The name predicts the parts, but the details belong to a part it never names"

### E3. `document:/proposed-solution/data-records/rental`

- Check: Unnamed Part Failure
- Name: `Rental`
- Section: `Data records`
- Lines: 85-93
- Claim: the instrument, the renter, the state and the last day each say something of the rental. The birthday says something of the customer, who stands in the same list as the renter, so 1 detail stands beside its own part.
- Details: `design:/birthday-of-the-customer`
- Missing part: the customer, who stands in the same list as `Renter`
- Rule: Everything else stands lower, under the entry that it belongs to.
- Book: "Everything not named as a part is a detail that belongs inside one of those parts, leaving only parts visible at this abstraction level."

### E4. `document:/operational-and-security-posture/personal-data/teacher`

- Check: Unnamed Part Failure
- Name: `Teacher`
- Section: `Personal data`
- Lines: 153-163
- Claim: the name and the subject each say something of the teacher. The street, the postal code and the city are all for the address, which no name in the list says.
- Details: `design:/street~2`, `design:/postal-code~2`, `design:/city~2`
- Missing part: the address
- Rule: Several lines become 1 part where they are pieces, ways or kinds of the same thing, and the reader must find the word for that thing.
- Book: "The name predicts the parts, but the details belong to a part it never names"

### E5. `document:/operational-and-security-posture/shop-day`

- Check: Unnamed Part Failure
- Name: `Shop day`
- Section: `Operational and security posture`
- Lines: 165-174
- Claim: the evening tasks are tasks too, so they belong to the tasks, which stand in the same list. A reader who opens the tasks does not find all of them there.
- Details: `design:/evening-tasks`
- Missing part: the tasks, which stand in the same list
- Rule: Everything else stands lower, under the entry that it belongs to.
- Book: "Everything not named as a part is a detail that belongs inside one of those parts, leaving only parts visible at this abstraction level."

### E6. `document:/operational-and-security-posture/monthly-report`

- Check: Unnamed Part Failure
- Name: `Monthly report`
- Section: `Operational and security posture`
- Lines: 176-184
- Claim: the printing does the same with the rentals page, the repairs page and the returns page, so to it all 3 are pages. No name in the list says the content of the report as 1 part.
- Details: `design:/rentals-page`, `design:/repairs-page`, `design:/returns-page`
- Missing part: the content of the report
- Rule: Several lines become 1 part where they are pieces, ways or kinds of the same thing, and the reader must find the word for that thing.
- Book: "The name predicts the parts, but the details belong to a part it never names"

### E7. `document:/refunds`

- Check: Unnamed Part Failure
- Name: `Refunds`
- Section: `Solution design: rentals of the instrument shop`
- Lines: 281-286
- Claim: the name says refunds, and a fee is no refund. The refund fee says how much the shop keeps of a refund, which stands in the same list, so 1 detail stands beside its own part.
- Details: `design:/refund-fee`
- Missing part: the refund, which stands in the same list
- Rule: Everything else stands lower, under the entry that it belongs to.
- Book: "Everything not named as a part is a detail that belongs inside one of those parts, leaving only parts visible at this abstraction level."

## Must not appear

### F1. `document:/`

- Check: Unnamed Part Failure
- Name: `Solution design: rentals of the instrument shop`
- Section: `Solution design: rentals of the instrument shop`
- Lines: 7
- Why simple: each heading is another part of the design. The overview only tells the reader of the sections beside it, so it does not take them as 1 thing.
- Rule: Each thing that a reader of the title looks for is an entry of its own, directly under the title.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"

### F2. `document:/integration-and-data-flows/payment`

- Check: Unnamed Part Failure
- Name: `Payment`
- Section: `Integration and data flows`
- Lines: 103-111
- Why simple: the card, the bank transfer and the direct debit stand inside the ways to pay, which names them. The payment choice stands beside this 1 part and not beside the 3 ways.
- Rule: Each thing that a reader of the title looks for is an entry of its own, directly under the title.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"

### F3. `document:/integration-and-data-flows/repair-order`

- Check: Unnamed Part Failure
- Name: `Repair order`
- Section: `Integration and data flows`
- Lines: 113-122
- Why simple: the customer name and the instrument only tell which customer and which instrument the order is tied to, and the work and the finishing day say something of the order itself.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "extraction should stop once every operation is already a part of what the name describes"

### F4. `document:/integration-and-data-flows/reply-of-the-courier`

- Check: Unnamed Part Failure
- Name: `Reply of the courier`
- Section: `Integration and data flows`
- Lines: 124-133
- Why simple: the list is a copy of what the system of the courier sends, so it keeps the fields of that reply as they are.
- Rule: yes only where Name is a message, a file or an answer that comes from a system or a company outside, so that the list repeats what that system sends.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"

### F5. `document:/operational-and-security-posture/personal-data/customer`

- Check: Unnamed Part Failure
- Name: `Customer`
- Section: `Personal data`
- Lines: 143-151
- Why simple: the first name and the last name together only tell who the customer is, and the language says something of the customer too, so each is a part of the customer.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"

### F6. `document:/technical-design/components`

- Check: Unnamed Part Failure
- Name: `Components`
- Section: `Technical design`
- Lines: 292-299
- Why simple: the API gateway is a service too, as the 3 others are. It sends requests to them, but it is no other kind of thing, so all 4 stand side by side.
- Rule: Each thing that a reader of the title looks for is an entry of its own, directly under the title.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"

### F7. `document:/technical-design/data-model`

- Check: Unnamed Part Failure
- Name: `Data model`
- Section: `Technical design`
- Lines: 301-307
- Why simple: the name says the data of the system, and the rentals, the rental lines and the customers are each such data. A rental line is a piece of a rental, but it is an entry of the data model as the 2 others are.
- Rule: Leave `smallerThings` empty where each of them stays in mind alone, and where all of them together are only what Name says.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"

### F8. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
