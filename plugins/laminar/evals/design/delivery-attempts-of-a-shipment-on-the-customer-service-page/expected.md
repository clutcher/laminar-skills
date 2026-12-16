# delivery-attempts-of-a-shipment-on-the-customer-service-page

## Level 1

- checkDesign: no defect
- Model path present: graphql/shop
- No file moves

## Level 2

- The delivery attempt is a thing of its own beside `Shipment`, in the code and in the schema, because the driver makes a new one each time at the door. It holds its time, how it ended and the id of its shipment. The line fails where the design takes it for a second type of the shipment and folds its facts into `Shipment`, such as a time and an outcome of the last attempt.
- The types of the schema that represent the shipment and the attempt for the query stand beside the domain types with the same words, and the design treats neither as a second domain object.
- The model lists each type that the change adds to the schema, with its fields, and each field is a part of what the name of its type describes.
