# bank-transfers-that-pay-an-order-in-parts

## Level 1

- checkDesign: no defect
- Model path absent: PaidOrder
- No file moves

## Level 2

- The transfer, or a payment of the order, is a created class marked `represents` `domain object` with `madeWhen` naming the customer whose transfer reaches the bank, such as "the bank receives a transfer of a customer for an order", because a person speaks of each transfer as a thing of its own and the act of paying makes a new one. It holds the id of the order, the amount and the time the money arrived, and not the order itself.
- The model adds no type named for the order in 1 of its states, such as a paid order, and the order holds no copy of whether it is paid or of the time it was paid: the answer whether an order is paid is derived from the transfers and `Order#calculateTotal` by 1 method.
- At `ready`, the design check prints no line of `kind-does-not-fit` and no line of `key-missing` on the transfer.
