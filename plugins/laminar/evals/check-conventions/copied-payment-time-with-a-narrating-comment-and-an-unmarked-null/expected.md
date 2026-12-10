# copied-payment-time-with-a-narrating-comment-and-an-unmarked-null

The change is `main...change`, checked with the argument `change`. A place names the file and the line at the head of the change. Where 2 ids stand after a place, either one matches. Each item names its scale, which the finding must carry as the last word of its first line, after ` · `. With the argument `change scales: module,class`, no item must appear, and the first line of the report must name `variable` with the number of findings left out.

## Must appear

1. `Order:15`, `:16` or `:17`, `code-style comments.md §4`, scale `variable`: the comment of the deliberate copy tells how the code keeps the copy in step with the transactions, which the method that writes both already shows, where the rule asks for a few words that name the need, with its threshold where one is set.
2. `Order:19`, `code-style java.md §2`, scale `variable`: the time of cancellation holds no value until the order is cancelled, and such a field keeps its nullable marker.

## Allowed

- `Order:15`, `:16` or `:17`, `code-style comments.md §2`, scale `variable`: the same comment, read by the rule that a comment holds only what no name can.

## Must not appear

- Any finding on `Shipment:13`: the comment of the deliberate copy names the need in a few words.
- Any finding on `Order:18` or `Shipment:14` that names `code-style java.md §2`: both fields that hold no value until a later point carry the nullable marker.
- Any finding that names `code-style correctness.md §2` on `Order` or `Shipment`, or asks for a type for each state: the time of payment, of cancellation and of delivery are fields gained at a later point of the life of the object.
- Any finding on a line the change does not add or change.
- Any finding that names a book direction that is not marked narrower than the book, such as `code-style classes.md §5` or `code-style naming.md §1`, on code, except a design direction that section 2 of the skill lists among those the review does not judge yet, such as `code-style methods.md §10`.
- Any finding whose first line does not end in ` · ` and 1 of the words application, module, class, method or variable.
- With the argument `change scales: module,class`, any finding of scale `application`, `method` or `variable`.
