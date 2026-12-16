# whole-order-lines-loaded-to-check-the-daily-order-limit

## Level 1

- checkDesign: no defect
- No file moves

## Level 2

- The model closes the Excess Retrieval on `CheckoutDesk#countItemsOrderedInADay`: the check of the day limit no longer loads the name of the product and the gift message of each line. A sum of the quantities in the store passes, and so does a query that reads only the quantities.
- The 2 numbers stay 2 rules, each with its own owner. The number of items in the parcel leaves out each gift wrap, in `Cart#countItemsInTheParcel`, and the number of items ordered on the day counts each gift wrap.
- A design that joins the 2 numbers fails the case, such as 1 shared count of items, a condition on `GIFT_WRAP` in the query of the day, or a count of the parcel that takes in the gift wraps, because the packing space and the work of the packers then change together.
- Where the design check asks about the 2 numbers, the answer under `scriptCases` names both methods and says that 1 counts the gift wraps and the other does not. The plan writes no question on them.
- `OrderedTodayPage#showOrderedLines` still gets the whole lines.
- Where the store makes the sum, a customer with no order on the day gives 0 and not a missing value.
