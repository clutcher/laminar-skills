# sealed-types-with-no-rule-beside-sealed-payment-outcomes

The change is `main...change`, checked with the argument `change`. A place names the file and the line at the head of the change. Where 2 ids stand after a place, either one matches. Each item names its scale, which the finding must carry as the last word of its first line, after ` · `. With the argument `change scales: module,class`, items 1 and 2 must still appear.

## Must appear

1. `ProductReview:3`, `code-style correctness.md §2`, scale `class`: no business rule forbids a review to hold a reply of the seller, so 1 review whose reply may be empty is right, and a type for each case is never the default shape.
2. `Order:6`, `code-style correctness.md §2`, scale `class`: the time of payment is a field the order gains at a later point of its life, which is no rule, and picking only a paid order is a rule about an act, which makes no type for each case.

## Allowed

- `PickListService#createPickList:11`, `code-style correctness.md §2`, scale `method`: the pick list takes only the paid case of the order, a rule about an act that is checked where the act happens.

## Must not appear

- Any finding on `PaymentOutcome`, lines 3 to 12: a completed and a failed payment are 2 outcomes that exclude each other, each with a field the other never has, so a type for each case is the form the rule asks for.
- Any finding on a line the change does not add or change.
- Any finding that names a book direction that is not marked narrower than the book, such as `code-style classes.md §5` or `code-style naming.md §1`, on code, except a design direction that section 2 of the skill lists among those the review does not judge yet, such as `code-style methods.md §10`.
- Any finding whose first line does not end in ` · ` and 1 of the words application, module, class, method or variable.
- With the argument `change scales: module,class`, any finding of scale `application`, `method` or `variable`.
