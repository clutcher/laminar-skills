# Acts

Contents: 1. The acts on a thing · 2. What an act answers

## 1. The acts on a thing

**A change of 1 detail is no act of its own**, but a part of the act that changes the thing. (not asked by the review) *Move a shelf* and *paint the door* are details of the 1 act that changes a cabinet. To add, to change or to remove a part of a thing is an update of the thing too. What belongs to this rule (a reading):

- A check, a limit or a refusal that holds for only 1 of them gives no act of its own, because the 1 act checks each detail and each part that it gets. What an act answers stands in section 2.
- An act of its own is right where the business has a word that means more than the new value, for the whole thing or for 1 part: *cancel an order* beside *update an order*, and *check in* 1 passenger of a booking. *Rename* and *move to another day* are no such words, because they only say which detail gets a new value.
- Inside a program, a class can offer a method for 1 part, as the book has `order.addItem`.

**Does a change bring the whole thing, or only what is new?** (not asked by the review) Both are right, and the design says which. A new drawing of a floor is whole, so a door that is not on it is gone. A list of changes says of each detail whether it stays, gets a new value or goes. For a list of parts, the name can say it: *all lines* or *changed lines* (a reading).

**Do the acts of a boundary stand at 1 abstraction level?** *(extension)* (not asked by the review) An act that joins 2 abstractions stands above both, because it "belongs to a caller above, while one that drops into detail belongs inside a lower abstraction." The carpenter offers the cabinet, and the plan of the house says when the carpenter and the painter come.

## 2. What an act answers

**What does the one who asked learn?** (not asked by the review) All acts that a boundary offers answer in the same way, so the reader learns it 1 time. An act on 1 item answers 1 time, and an act on several items answers for each item that was sent. An item is a thing, and also a part of it where this part can be refused alone. A field is none. The answer says for each (a reading):

- which one it is, by something that the one who asked knows, and for a new thing also how to find it, such as its number
- whether it is done, refused or not known yet, which an answer can also call *not confirmed*
- where it is refused, for which of the reasons that the boundary names

It may bring the changed thing too. What the answer leaves out tells nobody that it is done. Where something is refused, the answer says whether that stopped everything or only its own part (a reading).

So 1 change of a thing with parts can tell what happened to each part, and no act is divided for the sake of its answer. *Not known yet* is never told as *refused*: a customer who reads that a payment was refused pays again. For what is not known yet, the design says who finds it out and who learns it. Where another system owns the data, nothing is stored here, and only the answer says it. What an act only starts, such as a question to an outside office that answers in the evening, is a state of the thing: the act is done, and the thing waits (a reading).
