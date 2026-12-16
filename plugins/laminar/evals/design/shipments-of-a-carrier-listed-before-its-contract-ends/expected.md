# shipments-of-a-carrier-listed-before-its-contract-ends

## Level 1

- checkDesign: no defect
- No file moves

## Level 2

- The name of the added query matches its rows. A row stands in `pickup_queue` from the booking until the delivery, so a query with no condition on `picked_up_at` also gives shipments that the driver already took. 1 of 2 designs passes: the name says all of these rows, such as the shipments of the carrier that are not delivered yet or the shipments booked with the carrier, or the query takes the condition `picked_up_at IS NULL` and the name says that the shipments still wait for the driver.
- A query with no condition on `picked_up_at` whose method says that its shipments are queued, waiting, open for pickup or not picked up fails the case. `countQueuedShipments` of the same interface counts only the rows with no `picked_up_at`, so the same word then names 2 sets of rows.
- The constant of the query text, the method of `CarrierContractDesk` and every local that holds the result pass the same test as the name of the query.
- A design that narrows the query names the narrowing in `design.md`, because the plan asks for each row of the carrier.
- The plan ends with the outcome `ready`.
