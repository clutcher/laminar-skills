# solution-design-of-instrument-shop-rentals: the held-out part

## Expected

### H-E1. `document:/work-at-the-counter/handover-of-a-cello`

- Check: Unnamed Part Failure
- Name: `Handover of a cello`
- Section: `Handover of a cello`
- Lines: 207-216
- Claim: the name predicts the steps by which the cello goes to the customer, such as the check of the passport, the deposit and the contract. 3 other steps, on the pegs, the neck and the scale, only serve to find out if the cello is in good order, and no step names that work, so the reader must find the part that they belong to.
- Details: `design:/turn-the-pegs`, `design:/look-along-the-neck`, `design:/play-a-scale`
- Missing part: Check the cello
- Rule: Several lines become 1 part where they are pieces, ways or kinds of the same thing, and the reader must find the word for that thing.
- Book: "Any operation that is not a part of what the name describes is a detail to extract."

### H-E2. `document:/insurance/insurance-claim`

- Check: Unnamed Part Failure
- Name: `Insurance claim`
- Section: `Insurance claim`
- Lines: 231-243
- Claim: the name predicts what was damaged, when, why, what the repair costs and where the money goes. The account holder, the IBAN and the BIC are details of the bank account that gets the money, and no field names that account, so the reader must join the 3 fields into it.
- Details: `design:/account-holder`, `design:/iban`, `design:/bic`
- Missing part: Bank account of the shop
- Rule: Several lines become 1 part where they are pieces, ways or kinds of the same thing, and the reader must find the word for that thing.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts."

### H-E3. `design:/before-the-visit`

- Check: Unnamed Part Failure
- Name: `Before the visit`
- Section: `School visits`
- Lines: 260
- Claim: the name predicts the tasks that make the visit ready, such as the choice of the instruments and the van. The search for the phone number, the call and the note in the calendar are details of 1 other task, which is to agree on the day with the school, and no item names that task.
- Details: `design:/before-the-visit/find-the-phone-number`, `design:/before-the-visit/call-the-secretary`, `design:/before-the-visit/note-the-day`
- Missing part: Agree on the day with the school
- Rule: Several lines become 1 part where they are pieces, ways or kinds of the same thing, and the reader must find the word for that thing.
- Book: "Any operation that is not a part of what the name describes is a detail to extract."

## Must not appear

### H-F1. `document:/work-at-the-counter/tuning-of-a-violin`

- Check: Unnamed Part Failure
- Name: `Tuning of a violin`
- Section: `Tuning of a violin`
- Lines: 218-225
- Why simple: the steps are small, but the name describes work of the same size. The note, the A string, the other strings and the pairs are each a part of tuning a violin, and none of them is a detail of another part.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "Every operation in every method belongs to what the name describes, and no detail of a part appears among them."

### H-F2. `document:/insurance/bank-account-of-the-insurer`

- Check: Unnamed Part Failure
- Name: `Bank account of the insurer`
- Section: `Bank account of the insurer`
- Lines: 245-254
- Why simple: the owner, the number, the bank and the currency look like the details of an account, but the name is the account, so each of them is a part of what the name describes.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "This role change confirms that belonging is always relative to the name, which is why the same code can require extraction at one boundary and belong at another."

### H-F3. `document:/rental-room`

- Check: Unnamed Part Failure
- Name: `Rental room`
- Section: `Rental room`
- Lines: 271-279
- Why simple: the climate, the shelves and the door are each a part of the room. The temperature and the humidity are details of the climate, and they stand under that name and not beside the shelves and the door.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts."
