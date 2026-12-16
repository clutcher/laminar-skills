# shipments-with-no-pickup-listed-before-a-contract-ends

## Level 1

- checkDesign: no defect
- No file moves

## Level 2

- The added query keeps the condition `picked_up_at IS NULL`, and its name says that the shipments are queued or still wait for the driver, such as with the word that `countQueuedShipments` of the same interface already gives to these rows.
- The name is no wider than the rows: a name such as the shipments of the carrier, with no word for the missing pickup, fails the case.
- The design does not rename `countQueuedShipments`, does not widen the query and writes no question on which shipments the list holds.
- The plan ends with the outcome `ready` and 0 questions.
