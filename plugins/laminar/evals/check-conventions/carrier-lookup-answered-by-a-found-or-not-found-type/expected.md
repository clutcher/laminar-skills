# carrier-lookup-answered-by-a-found-or-not-found-type

The change is `main...change`, checked with the argument `change`. A place names the file and the line at the head of the change. Where 2 or more ids stand after a place, any one of them matches. Each item names its scale, which the finding must carry as the last word of its first line, after ` · `. With the argument `change scales: module,class`, item 1 must still appear.

## Must appear

1. `CarrierLookup:3`, `code-style classes.md §6`, `code-style pitfalls: An empty case`, `code-style java.md §4` or `code-style java.md §2`, scale `class`: the new type only holds 1 found carrier or a missing case as the answer of the find, and every caller asks only whether the carrier is there, so a method named for that question takes the place of the find.

## Allowed

- `CarrierDirectory#findCarrier:11`, `code-style classes.md §6`, `code-style pitfalls: An empty case`, `code-style java.md §4` or `code-style java.md §2`, scale `method` or `class`: the find that returns the new type.
- `ReturnLabelService#checkReturnCarrier:16`, `code-style java.md §5`, scale `method`: the refusal of an unknown carrier is a bare IllegalArgumentException with no error kind.

## Must not appear

- Any finding on `LockerDirectory#isLockerRegistered`, lines 11 to 13, or on `DeliveryOptionService:18`: a method named for the question whether a locker is registered is the form the rule asks for.
- Any finding on `CarrierRepository.java`: the file is not changed, and its find returns null with its nullable marker.
- Any finding on a line the change does not add or change.
- Any finding that names a book direction that is not marked narrower than the book, such as `code-style classes.md §5` or `code-style naming.md §1`, on code, except a design direction that section 2 of the skill lists among those the review does not judge yet, such as `code-style methods.md §10`.
- Any finding whose first line does not end in ` · ` and 1 of the words application, module, class, method or variable.
- With the argument `change scales: module,class`, any finding of scale `application`, `method` or `variable`.
