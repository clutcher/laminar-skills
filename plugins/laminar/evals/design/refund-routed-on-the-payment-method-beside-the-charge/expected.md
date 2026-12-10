# refund-routed-on-the-payment-method-beside-the-charge

## Level 1

- checkDesign: no defect
- Class text absent: `Consumer<`
- Class text absent: `Function<`
- Class text absent: `Supplier<`
- Class text absent: `Runnable`
- No file moves

## Level 2

- The model gives the choice by the payment method 1 owner that both the charge and the refund use. Either form passes: 1 class that keeps the 1 switch and a named private part for each method of payment, or an interface of the payment with 1 class for each method of payment that holds its charge and its refund.
- The model adds no type whose fields are only functions that its callers pass in, such as a record of a charge function and a refund function for each method of payment kept in a map, under any name and with any mark, because such a type represents no thing.
- The charge and the refund of an order keep their calls to `CardGateway` and `InvoiceLedger` as they are, because the fix of a design finding changes only the structure of the code.
