# closed-question-on-a-status-and-creations-named-for-a-missing-field

The change is `main...change`, checked with the argument `change`. A place names the file and the line at the head of the change. Where 2 ids stand after a place, either one matches. Each item names its scale, which the finding must carry as the last word of its first line, after ` · `. With the argument `change scales: module,class`, no item must appear, and the first line of the report must name `method` with the number of findings left out.

## Must appear

1. `OrderStatus#isClosed:10`, `code-style correctness.md §2`, scale `method`: the named question over 2 values of the order status stands on the closed set itself, while which values end a process is a rule of that process; it belongs to the order that holds the status, or to the class of work whose process asks it.
2. `Parcel#startUndispatched:19`, `code-style naming.md §8`, scale `method`: the creation names a field that it leaves without a value, a later point of the process that has not come yet, and not the act that makes the parcel.

## Must not appear

- Any finding on `Shipment#isFinished`, lines 22 to 27: the question reads the own status of the shipment, and the shipment holds that status.
- Any finding on `Shipment#createEmpty`, lines 18 to 20, that names `code-style naming.md §8` or `code-style classes.md §6`: an empty shipment that parcels are added to is the state that every new shipment starts in, which the business names for the whole shipment.
- Any finding on `Order#place`, lines 23 to 25, that names `code-style naming.md §8` or `code-style classes.md §6`: the creation names the act that makes the order, also where the tracking number stays without a value.
- Any finding that names `code-style correctness.md §2` on `Order` or `Parcel` and asks for a type for each state: the tracking number and the time of dispatch are fields gained at a later point of the life of the object.
- Any finding on a line the change does not add or change.
- Any finding that names a book direction that is not marked narrower than the book, such as `code-style classes.md §5` or `code-style naming.md §1`, on code, except a design direction that section 2 of the skill lists among those the review does not judge yet, such as `code-style methods.md §10`.
- Any finding whose first line does not end in ` · ` and 1 of the words application, module, class, method or variable.
- With the argument `change scales: module,class`, any finding of scale `application`, `method` or `variable`.
