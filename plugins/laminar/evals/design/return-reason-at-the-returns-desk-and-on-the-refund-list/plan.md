# Plan: keep why a customer sent a product back

The returns desk now asks each customer why the product comes back: it is damaged, it is the wrong product, or the customer does not want it any more. The desk reads the answer in its list of the day. The accounting staff read it in their list of the refunds, beside the amount. The shop also pays money back with no product sent back, such as for a late delivery, and such a line shows no reason.

## Changes

1. `ReturnsDeskService#receiveReturn` also takes the reason, and the shop keeps it.
2. Each line of `ReturnsDeskService#writeReturnsOfDay` also shows the reason.
3. Each line of `RefundListService#writeRefundsOfDay` also shows the reason where a product came back. The accounting staff read up to 500 lines a day.
4. Tests: a reason that both lists show, and a refund with no product sent back.
