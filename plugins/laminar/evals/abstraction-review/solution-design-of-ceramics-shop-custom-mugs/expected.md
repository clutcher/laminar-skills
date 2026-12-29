# solution-design-of-ceramics-shop-custom-mugs

- Template: `solution-design`
- Document: `document.md`
- Held-out part: the sections from `Operational and security posture` to `Cost and effort`, lines 119-173 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `document:/proposed-solution/custom-order`

- Check: Unnamed Part Failure
- Name: `Custom order`
- Section: `Proposed solution`
- Lines: 52-61
- Claim: the sketch, the painter, the deposit and the finishing day are each a part of the order. The payment deadline and the bank reference only serve the deposit, which stands in the same list, so 2 details stand beside their own part.
- Details: `design:/payment-deadline`, `design:/bank-reference`
- Missing part: the deposit, which stands in the same list
- Rule: Everything else stands lower, under the entry that it belongs to.
- Book: "Everything not named as a part is a detail that belongs inside one of those parts, leaving only parts visible at this abstraction level."

### E2. `document:/proposed-solution/packing-an-order`

- Check: Unnamed Part Failure
- Name: `Packing an order`
- Section: `Proposed solution`
- Lines: 71-80
- Claim: the packer checks the mug, chooses the box and seals it, and each is a step of the packing. The paper colour, the tag shape and the bow shape are all for the gift wrapping, which no name in the list says.
- Details: `design:/paper-colour`, `design:/tag-shape`, `design:/bow-shape`
- Missing part: the gift wrapping
- Rule: Several lines become 1 part where they are pieces, ways or kinds of the same thing, and the reader must find the word for that thing.
- Book: "The name predicts the parts, but the details belong to a part it never names"

### E3. `document:/integration-and-data-flows/export-to-the-kiln-planner`

- Check: Unnamed Part Failure
- Name: `Export to the kiln planner`
- Section: `Integration and data flows`
- Lines: 110-117
- Claim: collecting, grouping and sending are the steps of the export, and the age of a log file is only for the log, which no name in the list says.
- Details: `design:/log-file-age`
- Missing part: the log
- Rule: every number that belongs to Name only through that thing. 1 number is enough.
- Book: "If one entry is a three-paragraph recipe for marinating chicken, that entry is a detail sitting among parts of the menu."

## Must not appear

### F1. `document:/proposed-solution/mug`

- Check: Unnamed Part Failure
- Name: `Mug`
- Section: `Proposed solution`
- Lines: 41-50
- Why simple: the glaze, the volume, the handle shape and the price are each a property of the mug itself, so all 4 fit that choice in the same way.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "extraction should stop once every operation is already a part of what the name describes"

### F2. `document:/proposed-solution/care-booklet`

- Check: Unnamed Part Failure
- Name: `Care booklet`
- Section: `Proposed solution`
- Lines: 63-69
- Why simple: the page count, the paper and the language are each a property of the booklet, and the name of the list says the booklet.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"

### F3. `document:/proposed-solution/delivery-methods`

- Check: Unnamed Part Failure
- Name: `Delivery methods`
- Section: `Proposed solution`
- Lines: 82-88
- Why simple: the van, the bike and the courier are each 1 way to deliver, and the name of the list says the ways to deliver, so all 3 fit that choice in the same way.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"

### F4. `document:/proposed-solution/gallery`

- Check: Unnamed Part Failure
- Name: `Gallery`
- Section: `Proposed solution`
- Lines: 90-96
- Why simple: the thumbnail size, the zoom level and the photo order are each a property of the gallery, and the name of the list says the gallery.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"

### F5. `document:/integration-and-data-flows/order-events`

- Check: Unnamed Part Failure
- Name: `Order events`
- Section: `Integration and data flows`
- Lines: 102-108
- Why simple: each event is another moment in the life of an order. The 3 names share the word order, and a shared word makes no detail.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "extraction should stop once every operation is already a part of what the name describes"

### F7. `design:/bank-reference`

- Check: Prediction Failure
- Name: `Bank reference`
- Section: `Proposed solution`
- Lines: 60
- Why simple: the reference of a bank transfer is commonly the text that the payer writes on it, and that is what the line states. The name has another usual meaning too, a number that the bank gives, and the text denies only that one.
- Rule: in that meaning, the thing can well be, do or hold this.
- Book: "When a name predicts accurately, the reader works with the name and never looks at what sits behind it."

### F6. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets.
