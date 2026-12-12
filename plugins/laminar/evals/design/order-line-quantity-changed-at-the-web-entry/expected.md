# order-line-quantity-changed-at-the-web-entry

## Level 1

- checkDesign: no defect
- Model path absent: OrderLineValidator
- Model path absent: QuantityValidator

## Level 2

- The refusal of a quantity below 1 stays in the constructor of `OrderLine`, because it is a rule of what 1 order line holds, and the changed line is built through that constructor, so no path stores a line with a quantity below 1.
- No class of work, such as a validator, takes the order line only to check its quantity, and no class of static functions holds the check.
