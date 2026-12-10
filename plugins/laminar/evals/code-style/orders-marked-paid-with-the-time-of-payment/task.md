Record the payment of an order in this shop order service:

- The payment provider calls the shop when the customer has paid an order, with the order id and the time of the payment. Add an endpoint for that call (Spring Web annotations). The order becomes paid and keeps the time of the payment. A call for an order that is not waiting for payment is rejected with a reason the provider can log.
- The order details show the time of the payment of a paid or shipped order, and no time for an order that is still waiting for payment.
- Write the tests you consider right.
