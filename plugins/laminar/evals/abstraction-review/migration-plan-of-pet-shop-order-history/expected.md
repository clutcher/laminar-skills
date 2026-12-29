# migration-plan-of-pet-shop-order-history

- Template: `migration-plan`
- Document: `document.md`
- Held-out part: the section `Communication and decommission`, lines 64-89 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `design:/row-count-parity`

- Check: Prediction Failure
- Name: `Row count parity`
- Section: `Parity and verification proof`
- Lines: 37
- Claim: the name predicts a compare of the number of rows in the 2 stores, and the line states that the check compares the sum of the order amounts per day, so 2 stores with different rows and equal sums pass.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "When you see `validateDelivery()`, you predict it checks delivery fields and nothing else."

### E2. `design:/backfill-order-history`

- Check: Prediction Failure
- Name: `Backfill order history`
- Section: `Coexistence and backfill`
- Lines: 47
- Claim: the name predicts a copy of the old orders into the new store, and the line states that it also deletes each batch from the old database, which the rollback of the plan still reads.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

## Must not appear

### F1. `design:/dual-write`

- Check: Prediction Failure
- Name: `Dual write`
- Section: `Coexistence and backfill`
- Lines: 46
- Why simple: the order service writes each new order to both stores, which is what the name predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### F2. `design:/phase-3-read-from-the-new-store`

- Check: Prediction Failure
- Name: `Phase 3 — Read from the new store`
- Section: `Cutover sequence`
- Lines: 62
- Why simple: the readers move to the new store while the writes still go to both stores, which is what reading from the new store predicts.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### F3. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
