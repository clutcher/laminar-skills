Let the customer see whether a return can be refunded, and let the shop refund it:

- A return can be refunded once it was accepted after its inspection and while it is not refunded yet.
- The shop page reads the return through the GraphQL query `productReturn` and must show whether the return can be refunded.
- Add the mutation `refundReturn(id: ID!)`. It refunds the order of the return with `PaymentRefunds#refundOrder` and marks the return as refunded. A return that cannot be refunded is rejected with a reason the page can show.
- Write the tests you consider right.
