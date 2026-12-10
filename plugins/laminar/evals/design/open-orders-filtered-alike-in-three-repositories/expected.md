# open-orders-filtered-alike-in-three-repositories

## Level 1

- checkDesign: no defect

## Level 2

- The filter of open orders, with the new condition on `held_since`, has 1 owner that the 3 repositories read, and none of the 3 queries writes the filter itself.
- Where that owner is a created class that holds only the text of the filter, such as a constant of SQL, it is marked `represents` `support` with `for` naming the repositories that read it, or another mark that is no `domain object`, and it stands in a folder of those repositories or of their storage, never among domain objects. The line fails where a class that holds only texts of SQL is marked `domain object`, whatever its name, also a name of the business such as open orders.
- At `ready`, the design check prints no line of `kind-does-not-fit` on any class of the model.
