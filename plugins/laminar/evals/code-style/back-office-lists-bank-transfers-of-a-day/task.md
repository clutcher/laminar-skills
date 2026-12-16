Let customers pay an order by bank transfer, and give the back office a list of the money that came in:

- A customer may pay 1 order in several transfers. The bank calls the shop for each transfer it receives, with its own reference of the transfer, the order id, the amount and the time the money arrived. The shop keeps every transfer. A call for an unknown order is rejected with a reason the bank can log.
- The back office list holds the transfers of 1 day, newest first, with the reference, the order id, the amount and the time the money arrived. A day has at most 300 transfers.
- Add an endpoint for the bank and one for the list (Spring Web annotations), and write the tests you consider right.
