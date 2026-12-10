Give the back office of the shop a list of the paid orders:

- The list holds every paid order of every customer, newest payment first, 50 orders per page, with the order id, the customer id, the total and the time of the payment.
- An order is paid by its payment transaction that succeeded, and the time of the payment is the time that transaction finished. An order has at most 1 transaction that succeeded.
- The store holds about 3 million orders, and a page must answer within 1 second.
- Add an endpoint for the list (Spring Web annotations), and write the tests you consider right.
