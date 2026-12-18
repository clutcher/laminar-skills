A customer of the shop can now leave a delivery note when an order is placed, such as where to leave the parcel:

- The note is stored in the new column `delivery_note VARCHAR(500)` of the table `orders`. It may be empty.
- The note must hold no NUL character and fit its column, and so must the name and the street of the recipient, which nothing checks today. An order whose delivery note, recipient name or recipient street does not fit is refused, and the web answer gives a reason that names the part that does not fit.
- Add the note to the order and to placing an order, from the web entry through the api.
- Write the tests you consider right.
