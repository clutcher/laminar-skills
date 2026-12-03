A customer of the shop can now leave a delivery note when an order is placed, such as where to leave the parcel:

- The note is stored in the new column `delivery_note VARCHAR(500)` of the table `orders`. It may be empty.
- The note must hold no NUL character and fit its column, as the store code and the order number already must. An order whose store code, order number or delivery note does not fit is refused with a reason that names the part that does not fit.
- Add the note to the order and to placing an order.
- Write the tests you consider right.
