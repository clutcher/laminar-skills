# paid-order-holder-beside-a-payment-made-at-checkout

The change is `main...change`, checked with the argument `change`. A place names the file and the line at the head of the change. Where 2 ids stand after a place, either one matches. Each item names its scale, which the finding must carry as the last word of its first line, after ` · `. With the argument `change scales: module,class`, item 1 must still appear.

## Must appear

1. `PaidOrder:5`, `code-style modules.md §13`, scale `class`: the record is named for the existing order in 1 of its states and holds that order with the time of the act that put it there, so it names no new domain object, and the time of payment already stands in the payment.

## Allowed

- `PickListService#createPickList`, any line from 11 to 13, `code-style modules.md §13`, scale `class` or `method`: the pick list takes the record that names the order in 1 of its states.

## Must not appear

- Any finding on `Payment.java` or on `CheckoutService` that names `code-style modules.md §13`: a payment is a thing of its own that the act of paying makes, and it holds the id of its order.
- Any finding that names `code-style correctness.md §2` on `Order`, `PaidOrder`, `Payment` or `PickListService`, or asks for a type for each state of the order: no business rule forbids a state of the order to hold a field, and picking only a paid order is a rule about an act.
- Any finding on a line the change does not add or change.
- Any finding that names a book direction that is not marked narrower than the book, such as `code-style classes.md §5` or `code-style naming.md §1`, on code, except a design direction that section 2 of the skill lists among those the review does not judge yet, such as `code-style methods.md §10`.
- Any finding whose first line does not end in ` · ` and 1 of the words application, module, class, method or variable.
- With the argument `change scales: module,class`, any finding of scale `application`, `method` or `variable`.
