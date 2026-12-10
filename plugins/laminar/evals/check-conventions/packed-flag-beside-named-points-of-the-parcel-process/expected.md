# packed-flag-beside-named-points-of-the-parcel-process

The change is `main...change`, checked with the argument `change`. A place names the file and the line at the head of the change. Where 2 ids stand after a place, either one matches. Each item names its scale, which the finding must carry as the last word of its first line, after ` · `. With the argument `change scales: module,class`, item 1 must appear where the run without the filter gave it the scale `class`, and the first line of the report must name each scale left out with the number of findings it left out.

## Must appear

1. `Parcel:12`, `code-style classes.md §6` or `code-style pitfalls: Enums Over Boolean Flags`, scale `variable` or `class`: the boolean names 1 point of the process a parcel goes through, packed, where the business also names picking and shipping, so it is a detail of the process the class never names, which gets 1 closed set of named values.

## Allowed

- `Parcel#markPacked`, lines 24 to 26, or `Parcel#isPacked`, lines 28 to 30, `code-style classes.md §6` or `code-style pitfalls: Enums Over Boolean Flags`, scale `method`: the methods that set and read the boolean.

## Must not appear

- Any finding on `Customer`, lines 7 to 26: whether a customer is active is all the business names for that property of the customer itself, a real state that stays a boolean.
- Any finding on a line the change does not add or change.
- Any finding that names a book direction that is not marked narrower than the book, such as `code-style classes.md §5` or `code-style naming.md §1`, on code, except a design direction that section 2 of the skill lists among those the review does not judge yet, such as `code-style methods.md §10`.
- Any finding whose first line does not end in ` · ` and 1 of the words application, module, class, method or variable.
- With the argument `change scales: module,class`, any finding of scale `application`, `method` or `variable`.
