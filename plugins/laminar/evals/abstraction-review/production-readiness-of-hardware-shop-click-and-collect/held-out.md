# production-readiness-of-hardware-shop-click-and-collect: the held-out part

No tuning reads this file. The held-out part is the section `Recovery and security hygiene`, lines 57-66 of `document.md`.

## Expected

### H-E1. `design:/nightly-backup`

- Check: Prediction Failure
- Name: `Nightly backup`
- Section: `Recovery and security hygiene`
- Lines: 59
- Claim: the name predicts a backup that runs once each night, and the line states that it copies the booking table to the reporting database every 15 minutes.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### H-E2. `design:/reporting-database`

- Check: Incomplete Mental Model
- Name: `Reporting database`
- Section: `Recovery and security hygiene`
- Lines: 63
- Claim: Nightly backup itself copies the booking table into the reporting database, and the Store report job itself writes the bookings of the day into it. No abstraction stands between them and the database, so a reader of 1 writer cannot see that the other writes the same bookings.
- Rule: the text says that the writer makes the change with nobody between, or that the others ask this writer for it.
- Book: "the mental model at each location feels finished and the reasoning feels sound"

## Must not appear

### H-F1. `design:/restore-drill`

- Check: Prediction Failure
- Name: `Restore drill`
- Section: `Recovery and security hygiene`
- Lines: 60
- Why simple: the team restores the table into staging from the latest backup and measures the time, which is what a restore drill predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### H-F2. `design:/disable-click-and-collect`

- Check: Prediction Failure
- Name: `Disable click and collect`
- Section: `Recovery and security hygiene`
- Lines: 61
- Why simple: the flag hides click and collect on every page where a customer can start it, which is what the name predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."
