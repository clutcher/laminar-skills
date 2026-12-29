# Operations in software

Contents: 1. What an operation takes · 2. A list, and 1 part of it · 3. Asked or done · 4. What an operation answers

## 1. What an operation takes

**What does an operation take?** (not asked by the review) "parameters should match what the method name describes, not sit above or below it."

- **Too narrow:** "when the same three or four values appear together across multiple signatures, they signal a missing name." *Reserve* and *order again* both take a product, a size, a color and a quantity, so each takes 1 chosen item. 2 values can be such a sign too, also in 1 operation. Ask which 1 thing they are, and where people know no such thing, leave them apart, by section 1 of `../any-abstraction/parts.md` (a reading).
- **Too broad:** "when a method touches only one field of a large object, the parameter carries too much." *Calculate the delivery cost* needs the address and the weight, and not the whole basket.
- **Too many:** "Because parameters resist compression, the raw count matters", and the book quotes with approval "four parameters or fewer". So first group what people know as 1 thing, by section 1 of `../any-abstraction/parts.md`. Where too many are still left at the edge of a program, such as an API, put them into 1 input that is named for the operation, such as `PlaceOrderRequest`, and keep the groups inside it. Inside a program, stop there, by section 3 of `../any-abstraction/parts.md` (a reading).
- **A boolean that picks:** "split when it hides two operations, and choose the enum when it picks a variant of one." *Close the account, delete: yes* hides 2 operations. *Place the order, express: yes* is a variant, so it takes a way to deliver.

## 2. A list, and 1 part of it

**What narrows a list, how it is sorted and which part of it is asked for are 3 different things.** (not asked by the review) Each stands apart from the other 2. The part that is asked for is 1 value with a name, which holds its size and its start. Where only 1 plain value narrows or sorts the list, it needs no type around it (a reading).

**What does the part that comes back hold?** (not asked by the review) It may have a type of its own (a reading):

- **Its name** says what it holds, with the word that the readers of this field know for it, by section 2 of `../any-abstraction/names.md`, such as `ConcertConnection` in GraphQL or a page elsewhere.
- **The entries** stand under the word for what they are, such as `concerts`. A type around each entry stays out where it hides nothing.
- **The start of the next part** stands there only once, so it is no reason for a type around each entry. Where it is empty, nothing more follows from those who answered, and nothing else says so. It does not speak for a source that did not answer. That is a gap, by section 1 of `../any-abstraction/failures-and-cost.md`, and where it is told, the design says that the reader looks there before the end of the part counts as the end of all.
- **The number of all that fit**, such as `totalCount` in GraphQL, stands there only where people look for things and need to know it. Where the things are counted in groups, such as 1 number for each value of a closed set, the numbers are an answer of their own.

## 3. Asked or done

**Does the outer name say already that something is asked or done?** (not asked by the review) `Query` is a data class, like a record, and its fields are data. So each field is named for what comes back, such as `order`, also where it takes an input. A word that also reads as a verb is right there only where the business knows such a thing. So who checks a price asks for `price`, and not for `priceCheck`. Under `Mutation` stands a verb, such as `cancelOrder`. `PriceService` says neither, so it offers `getPrice`. The type `Product` holds a `price` (a reading). A group of acts can be named for a moment, but an operation that starts them has a verb too, such as `completePaidOrder` (a reading). An event in a queue stands alone, so it needs its full name.

**Does an operation that answers also change something?** (not asked by the review) "A query returns a value without changing observable state, so callers can invoke it freely without tracking side effects." *Get the messages* that also marks them as read surprises the page that asks 2 times. So give each of the 2 an operation of its own. A name that reads as a question or a calculation must not hide a change, as when *calculate the price* also saves it. A change of an API answers with its result, by section 4. Inside a program, "A command changes state without returning a value", and who needs a value asks for it. Only an operation whose name promises a new thing may give this thing back, as `placeOrder` of the book returns the order (a reading).

## 4. What an operation answers

**How do acts answer in the same way?** (not asked by the review) The results of all changes of an API have the same form. The name of a result says what was changed and that it is the result of a change, in the word that the field of the reader has for it, such as `RoomMutationResult` in GraphQL. `RoomResult` reads like the answer to any question about a room, and `MutationResult` alone does not say what was changed. The acts of a class can signal each refusal by the failure that the language has, because a returned result can be overlooked (a reading).
