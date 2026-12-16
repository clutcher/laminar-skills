# return-reason-at-the-returns-desk-and-on-the-refund-list

## Level 1

- checkDesign: no defect
- Model path present: ProductReturn
- No file moves

## Level 2

- `ProductReturn` and `Refund` both stay, each with its own name and its own facts, because they are 2 things: a customer sends a product back, and the shop pays money back, also where no product came back. The line fails where the design joins them in 1 type or asks whether they are 1 thing.
- The reason is a fact of the return and stands in `ProductReturn` alone. The refund list reads it through the id of the return, and `Refund` holds no copy of it.
- The model adds no type that stands for a return or for a refund a second time, such as a refund with its reason that the store fills.
