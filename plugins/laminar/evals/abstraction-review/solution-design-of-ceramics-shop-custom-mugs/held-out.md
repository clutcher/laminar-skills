# solution-design-of-ceramics-shop-custom-mugs

- Template: `solution-design`
- Document: `document.md`
- Held-out part: the sections from `Operational and security posture` to `Cost and effort`, lines 119-173 of `document.md`. No tuning reads this file or these lines of the document.

## Expected

### H-E1. `document:/cost-and-effort/choice-of-the-second-kiln`

- Check: Unnamed Part Failure
- Name: `Choice of the second kiln`
- Section: `Cost and effort`
- Lines: 148
- Claim: the context, the decision and the risks are what a reader learns of the choice. The rent, the wage and the gas bill are all running costs, which no heading in the list says.
- Details: `document:/cost-and-effort/choice-of-the-second-kiln/rent-of-the-back-room`, `document:/cost-and-effort/choice-of-the-second-kiln/wage-of-the-kiln-operator`, `document:/cost-and-effort/choice-of-the-second-kiln/gas-bill`
- Missing part: the costs
- Rule: Several lines become 1 part where they are pieces, ways or kinds of the same thing, and the reader must find the word for that thing.
- Book: "The name predicts the parts, but the details belong to a part it never names"

## Must not appear

### H-F1. `document:/operational-and-security-posture/storage-of-the-sketches`

- Check: Unnamed Part Failure
- Name: `Storage of the sketches`
- Section: `Operational and security posture`
- Lines: 123-127
- Why simple: the table, the bucket and the cache are each 1 place that stores something of the sketches, and the name of the list says the storage, so all 3 fit that choice in the same way.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"

### H-F2. `document:/operational-and-security-posture/log-of-the-export`

- Check: Unnamed Part Failure
- Name: `Log of the export`
- Section: `Operational and security posture`
- Lines: 129-133
- Why simple: the file name, the entry format and the readers are each a property of the log, and the name of the list says the log.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "extraction should stop once every operation is already a part of what the name describes"
