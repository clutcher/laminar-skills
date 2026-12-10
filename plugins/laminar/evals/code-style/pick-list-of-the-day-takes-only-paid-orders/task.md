Let the warehouse make the pick list of the day:

- The shift lead chooses the orders of the day by their ids. The pick list holds 1 line per product, with the quantity summed over the chosen orders.
- Only a paid order may be picked. Where a chosen order is not paid, the whole pick list is rejected with a reason that names that order, and no pick list is made.
- Write the tests you consider right.
