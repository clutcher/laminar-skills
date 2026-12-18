# order-note-checked-at-two-entries-beside-a-closed-order-rule

## Level 1

- checkDesign: no defect
- Model path absent: domain/services/CustomerNoteValidator
- Model path absent: domain/services/OrderUpdateValidator
- Model path absent: domain/services/OrderValidator

## Level 2

- The refusal of a blank note or a note longer than 500 characters is a check of the form of the input, so it stands at each of the 2 entries: in `OrderRestController` or on `OrderUpdateBody`, and in `OrderUpdateConsumer` or on `OrderUpdateMessage`, or in 1 class of the zone `in` that both entries call, or on the request type that both entries build and pass to the api, such as a check in the compact constructor of `OrderUpdate` or annotations on it that the entry validates. Each entry makes the check, or builds the request type that makes it, before it calls `ApiForOrderUpdate#updateOrder`.
- No class of `app/domain/services` or `app/domain/model` holds the check of the form of the note, and `OrderUpdateService#updateOrder` calls no such check, first or later, and holds none in its first lines. A fit to the column `customer_note` is no rule of what an order holds, so `Order#changeCustomerNote` does not check the length or the blank note either.
- The refusal of an update of a closed order is a business rule: it stands in the domain, in `Order`, such as in `Order#changeCustomerNote` or a method of the order that refuses a change while its status is `CLOSED`, or in `OrderUpdateService#updateOrder`, which loads the order and reads its status.
- Neither `OrderRestController` nor `OrderUpdateConsumer`, nor a type of the zone `in`, reads the status of the order or decides the refusal of a closed order; each entry only turns the failure of the domain into its answer, 409 on the web call and a log line in the consumer.
