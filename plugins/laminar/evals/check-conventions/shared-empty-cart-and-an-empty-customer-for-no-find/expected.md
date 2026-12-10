# shared-empty-cart-and-an-empty-customer-for-no-find

The change is `main...change`, checked with the argument `change`. A place names the file and the line at the head of the change. Where 2 ids stand after a place, either one matches. Each item names its scale, which the finding must carry as the last word of its first line, after ` · `. With the argument `change scales: module,class`, item 2 must appear where the run without the filter gave it the scale `class`, and the first line of the report must name each scale left out with the number of findings it left out.

## Must appear

1. `Cart:8`, `code-style classes.md §6` or `code-style pitfalls: An empty case`, scale `variable`: 1 shared empty cart is an object that can change, since `addLine` adds to its list, so a line added to it reaches every session that gets the empty cart; never share an object that can change.
2. `Customer#empty:15` or `CustomerDirectory#getCustomerByEmail:16`, `code-style classes.md §6` or `code-style pitfalls: An empty case`, scale `method` or `class`: the find builds a customer with its fields left missing only to stand for no customer, where the bare missing value already says that.

## Allowed

- `CartService#getCartOfSession:14`, `code-style classes.md §6` or `code-style pitfalls: An empty case`, scale `method` or `variable`: the service hands out the shared empty cart.
- `Customer#empty:16`, `code-style java.md §2`, scale `method` or `variable`: the factory passes null to 3 fields that carry no nullable marker.

## Must not appear

- Any finding on `Discount:7` or on `DiscountService`: no discount is an empty case of an immutable value that behaves as a normal value, kept as 1 shared value of its type.
- Any finding on `CustomerDirectory#findCustomerById`, lines 22 to 24: the find returns null with its nullable marker for a missing customer, the form for a missing item that `java.md` gives.
- Any finding on a line the change does not add or change.
- Any finding that names a book direction that is not marked narrower than the book, such as `code-style classes.md §5` or `code-style naming.md §1`, on code, except a design direction that section 2 of the skill lists among those the review does not judge yet, such as `code-style methods.md §10`.
- Any finding whose first line does not end in ` · ` and 1 of the words application, module, class, method or variable.
- With the argument `change scales: module,class`, any finding of scale `application`, `method` or `variable`.
