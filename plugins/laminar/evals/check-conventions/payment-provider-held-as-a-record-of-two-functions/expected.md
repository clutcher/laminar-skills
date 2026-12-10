# payment-provider-held-as-a-record-of-two-functions

The change is `main...change`, checked with the argument `change`. A place names the file and the line at the head of the change. Where 2 ids stand after a place, either one matches. Each item names its scale, which the finding must carry as the last word of its first line, after ` · `. With the argument `change scales: module,class`, item 1 must still appear.

## Must appear

1. `PaymentRoute:8`, `code-style modules.md §13`, scale `class`: the record holds only 2 functions that its caller passes in and no rule of its own over them, so it is no domain object whatever its name; the functions only pick the work for each payment method, so the class that owns that choice gets 1 method for each payment method, called from 1 closed switch.

## Allowed

- `PaymentService`, any line from 9 to 14, `code-style modules.md §13`, scale `class`: the service builds and holds the routes.
- `PaymentService#chargeOrder:18` or `PaymentService#refundOrder:22`, `code-style java.md §4`, scale `method`: the lookup in a map chooses the work for each payment method where a closed switch over the enum lets the compiler check every case.

## Must not appear

- Any finding on `CardGateway.java`, `InvoiceDesk.java` or `PaymentMethod.java`: the files are not changed.
- Any finding on a line the change does not add or change.
- Any finding that names a book direction that is not marked narrower than the book, such as `code-style classes.md §5` or `code-style naming.md §1`, on code, except a design direction that section 2 of the skill lists among those the review does not judge yet, such as `code-style methods.md §10`.
- Any finding whose first line does not end in ` · ` and 1 of the words application, module, class, method or variable.
- With the argument `change scales: module,class`, any finding of scale `application`, `method` or `variable`.
