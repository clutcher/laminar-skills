# The checks of the review

This file holds the checks of the review by failure, which the skill `review` of the plugin laminar runs on your finished work.

Contents: 1. How to use this file · 2. The checks

## 1. How to use this file

Go through the checks for each abstraction after you write it and again after you change it. Where the review returns a finding, find its check id in a heading below. The label `(book)` marks a sentence of the book. Every other sentence here is the review's own. Under To consider stands what your text does not settle: the review asks, and you write the answer into the text.

These lines keep the review from a false question:

- The review reads 1 source and opens no link, so check a file beside the document yourself.
- Say of each value whether it is the rule of your design or how it is today.
- Use 1 name for 1 thing, and write the same method and path for an endpoint everywhere.
- Where a writer stops or writes only 1 time, say so at the place where you name it.
- Say at the call, or where you describe the called part, who builds it and that it takes only 1 item at a time.

## 2. The checks

### Prediction Failure (PF/misleadingName)

- Question: "Does my prediction from the name match what happens inside?" (book)
- Guide: "Before you write the internals of an abstraction, write what its name predicts, and check that the internals of the abstraction do exactly that." (the review's own)
- Failure: the abstraction is, does or holds something else than its name says, or also does something that its name hides. A statement that only tells more is no failure, and neither is one in a section that something there is bad or missing. The review leaves out the names in code unless you ask for them. That is a limit of the review, so check those names yourself.
- To consider: the name could stand on anything.
- Reason and fix: section 3 of `any-abstraction/names.md`, and for a type section 2 of `software/types.md`.

### Prediction Failure (PF/misplacedInnerPart)

- Question: "Does my prediction from the name match what happens inside?" (book)
- Guide: "Before you put an inner abstraction under a name, ask under which of the names beside each other a reader would look for it, and put it there." (the review's own)
- Failure: the name where an inner abstraction stands does not describe it, and no name beside it leads a reader to it. The review asks this only about the outermost names, such as those directly under the title of a document.
- To consider: a reader would look for it under another of the names.
- Reason and fix: section 1 of `any-abstraction/parts.md`.

### Unnamed Part Failure (UP/detailsAmongParts)

- Question: "Does each operation belong to what the name describes?" (book)
- Guide: "Any operation that is not a part of what the name describes is a detail to extract." (book)
- Failure: 1 or more inner abstractions are only for 1 part of what the name describes, and they stand beside the other parts. It is also a failure where a name only lists small steps or joins several things, and where the whole list is for 1 smaller thing that its name does not say. The values of a closed set, the public fields and the public methods of a class are each such a list.
- No failure: the name says the part that the whole list is for, as with a contract and its implementations. The name says a kind of thing or a thing, and each one is of that kind or is an act on that whole thing. A field only says who or what the whole is, or which other thing it is tied to, or 2 fields of 1 kind say different things of the whole. A type that copies the answer of another system can keep its loose details as long as it stays at the edge, also where the review reports them.
- Check yourself: a thing that stands under the one who only owns or uses it, and names beside each other that a reader cannot tell apart, by section 3 of `any-abstraction/names.md`.
- Reason and fix: sections 1, 2 and 3 of `any-abstraction/parts.md`, for a type section 1 of `software/types.md`, and for a closed set section 1 of `any-abstraction/states-and-values.md`.

### Incomplete Mental Model (IM/decisionInSeveralPlaces)

- Question: "Does the decision I am changing live in any other place?" (book)
- Guide: "Before you state a decision, find every other place of the source that states it, check that all of them give the same answer, and say which 1 abstraction owns the decision." (the review's own)
- Failure: 2 places give different answers for the same case and can never both be right, or 2 or more places state the same decision and your work names 2 or more abstractions that each work out its answer. A test or an example with numbers counts as an answer.
- No failure: an option that you only compare, a past event, or a task that somebody does once. The form of an entered value and a business rule are 2 different decisions.
- Check yourself: 2 different limits for 1 value, at the entry and inside, and 2 cells of 1 table row. The review does not report them.
- To consider: 2 names of the ones who decide may be 1 thing, such as `Checkout` and `Checkout service`. Or only 1 place states the decision and names 2 abstractions that work out the answer, so it can mean that they decide together.
- Reason and fix: sections 1 and 3 of `any-abstraction/owners.md`.

### Incomplete Mental Model (IM/changeInSeveralPlaces)

- Question: "Does the decision I am changing live in any other place?" (book)
- Guide: "Before you let an abstraction write some data, list every other abstraction that writes the same data, and say which 1 abstraction owns the data and makes each change that the others ask for." (the review's own)
- Failure: your work says that 2 or more writers each change the same data themselves, also where each creates records that the work goes on with, such as orders. It is one too where an abstraction beside the named owner changes the data itself. A table is no owner.
- No failure: all writers ask the owner. A writer stops, writes only 1 time, belongs to an option that is not chosen, or only adds lines that note what happened, such as to a log.
- To consider: your work does not say how several writers make the change, whether a writer goes on, or which part of 1 service makes the change for its 2 jobs.
- Reason and fix: section 2 of `any-abstraction/states-and-values.md`.

### Fail Fast (FF/failureToldAsSuccess)

- Question: "When something goes wrong, does the one who waits for the result learn it?" (the review's own)
- Guide: "For each thing that can go wrong, write what the one who waits for the result gets then, and check that this result claims nothing that did not happen." (the review's own)
- Failure: something goes wrong, and the one who waits gets a normal result that is not true, or gets nothing while somebody goes on as if the work was done.
- No failure: the result shows which part is missing, or takes a value that the design chooses, such as a flat price that is then charged. A run logs a failed item, goes on and reports no full success.
- Check yourself: whether the gap and its reason stand in the right place.
- To consider: your work does not say what the one who waits gets, whether an older value shows its age, why a list is empty, or whether somebody goes on.
- Reason and fix: section 1 of `any-abstraction/failures-and-cost.md`, and for software also section 1 of `software/failures-and-io.md`.

### Looped I/O (LI/oneRequestForEachItem)

- Question: "Does it send 1 request for each item, where 1 request takes all?" (the review's own)
- Guide: "Where work runs over several items and each one needs another system or stored data, ask for all items with 1 request where the other side takes them all, or say in the text that it takes only 1 item at a time." (the review's own)
- Failure: an abstraction sends 1 request for each item to another system or to stored data, your work shows a request to it, and 1 request could bring the same for all items. Requests at the same time are still 1 for each item.
- No failure: work that starts anew for each thing that comes in, a long list that goes out in groups, or another system for each item.
- To consider: your work shows no request to the other side, or does not say how many items it takes at once. Each request is an act with a result of its own, such as 1 payment for each customer, because 1 request for all may not be possible. The review can also report single requests to a system of your own people where your design plans an operation for many items, and you decide then.
- Reason and fix: section 3 of `any-abstraction/failures-and-cost.md`, and for software section 2 of `software/failures-and-io.md`.

### Leaked Details (LD/ruleInTheWrongPart)

- Question: "Does a screen, or a part that only passes data on, decide a business rule?" (the review's own)
- Guide: "Give each business rule to a part that holds business rules, and let a screen or a part that passes data on only ask for the answer." (the review's own)
- Failure: your work says that a screen or a part that only passes data on works out the answer of a business rule.
- No failure: how something looks, whether 1 entered value alone is allowed, who somebody is, how the work runs, and a right that needs only a role are no business rules.
- To consider: people can start an act by a condition of the business, and no text says that a part with business rules works the condition out.
- Reason and fix: section 1 of `any-abstraction/owners.md`.
