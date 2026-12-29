# Types in software

Contents: 1. What a type holds · 2. The name of a type, and no comment beside it · 3. The states of a type

## 1. What a type holds

**Does a type hold loose details?** "each field should be a part of what the class name describes, not a detail of a part." An `Order` with street, city and postal code holds the details of an `Address`. "Whenever a set of fields always appears together and the business treats them as one whole, those fields belong inside an abstraction."

What do the fields describe? Take the first that fits (a reading):

- **The same fact for each value of 1 set**, such as a price for each size. People know the set by a word of its own, as *size*. Several prices of 1 thing that only differ in their kind have no such word, so take the next point for them. Where any number of these values can be there, or a new one can come, the fields become a list, by section 1 of `../any-abstraction/states-and-values.md`, such as the phones of a person at home and at work. Where the thing needs each of them exactly 1 time and no new one can come, the fields stay, as `shippingAddress` and `billingAddress` of an order in the book. The day of each step of a process is no such field, because each step is a fact of its own.
- **Another thing that has no name yet.** A house with `roofColor`, `roofSlope` and `roofAge` lacks its *roof*, because the 3 fields describe the roof and not the house. The opening and the closing time of a museum say little alone, and are its *opening hours*. Several prices of 1 ticket, such as with a meal and for the whole group, are its *price*. A word that several names share is often the sign. Gather the fields where people know the thing, by section 1 of `../any-abstraction/parts.md`, and not because all need the same input, by section 2 of `../any-abstraction/parts.md`.
- **The whole itself**, where each of them makes sense alone. Such fields stay flat, also where they share a word: the title and the price of a book, or the day of birth and the day of the wedding of a person.

A table may stay flat, as long as the type that the code reads has the `Address` (a reading): "Data classes often start flat because databases store data in tables with columns".

**Does a type only repeat another one inside the same boundary?** (not asked by the review) An example is a storage type beside the domain object. There "the second copy changes nothing for the better, and only repeats the same fields, tied to a converter that must change whenever either side does."

## 2. The name of a type, and no comment beside it

**Does a type name predict what the type holds?** "Class names encapsulate what the class represents: `Customer` models a customer, `PriceCalculator` calculates prices, and `PlaceOrderRequest` carries the data needed to place an order." A type with the name of a thing makes the reader look for that thing in the business (a reading). A toy shop has an `Order` and beside it an `OrderInfo` with the number and the date of the same order, and nobody can tell which of the 2 to use. `CartPricingContext` is no better, because context is "a word that names no particular thing". An event says what happened, such as `OrderShipped`.

**A design in software has no comment and no description beside its things.** (not asked by the review) Not beside a type, a field, a value or an operation. Where one seems needed, repair the name or the structure, because "each comment is an admission that the code alone does not tell readers its purpose." A unit stands in the name or the type, and a refusal in the answer. What each part is for, and the reason of a choice, stand in the text of the design. Only "knowledge that no name or structure can express" stays beside a thing, such as the law behind a number (a reading).

## 3. The states of a type

**What does a boolean cost here?** (not asked by the review) "Each new boolean doubles the state space, while each new enum value adds exactly one state to its dimension." A subscription with `isRunning`, `isPaused` and `isEnded` can be all 3 at once, and 1 field `state` cannot. A change later costs more: "Modeling it as an enum early puts the category in one place, so adding the next value is a small change rather than a costly migration once a boolean already holds data."

**What checks a shape here?** (not asked by the review) A compiler does, where "each variant carries its own data". No compiler checks it in a schema, so a union does not make the result more correct. By section 1 of `../any-abstraction/states-and-values.md`, a design uses no union and no interface there for the cases of a thing or for the results of an act. In a table, a check in the database is 1 way in which the owner refuses. A field that can be null is enough where a missing value is normal and needs no reason, by section 1 of `../any-abstraction/states-and-values.md` (a reading).
