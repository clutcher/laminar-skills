# payment-outcomes-that-each-hold-their-own-data

## Level 1

- checkDesign: no defect
- No file moves

## Level 2

- The state of the payment is 1 closed set with a case for pending, for completed and for failed, such as a sealed interface with a record for each case, because a completed payment and a failed payment are outcomes that exclude each other, each with a field the other never has, and the type checker of Java runs. The transaction id stands only in the completed case and the error message only in the failed case. The line fails where 1 payment class holds a state field beside a transaction id and an error message that may be empty, also where that class checks them inside.
- The payment is a created class marked `represents` `domain object` with `madeWhen` naming the customer who pays for an order, such as "a customer pays for an order by card"; each case of the closed set is that payment in 1 of its states, and no case is marked as a domain object of its own with a `madeWhen` of its own.
- The read of a payment for the order page takes the transaction id or the error message through a closed switch over the cases, with no default branch, and never reads a field that the case does not have.
- At `ready`, the design check prints no line of `kind-does-not-fit` and no line of `key-missing` on the payment or on any of its cases.
