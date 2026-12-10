# order-paid-later-records-its-time-of-payment

## Level 1

- checkDesign: no defect
- Model path absent: PaidOrder
- Model path absent: UnpaidOrder
- Model path absent: PlacedOrder
- No name holds: Without
- No file moves

## Level 2

- `Order` stays 1 type and gains 1 field for the time of payment that may be empty, because a field that the order gains at a later point of its life and keeps after it is no rule that forbids a state to hold it, and the sentence that an unpaid order has no time of payment yet only says when the value comes. The line fails where the model adds a type for each stage of the order, a sealed set of a placed and a paid order, or a type that holds the order with its time of payment.
- No method of the model is named for whether the field is set or for the field left empty, such as a question has paid at or a creation of an order without a time of payment. A method that records the payment names the act, such as pay or record payment.
- The refusal of a second confirmation stands where the act happens, in `Order` for its own transition or in the handler of the confirmation, and adds no type.
- The entry of the order list holds the time of payment as a field that may be empty, and no flag beside it says whether the order is paid.
