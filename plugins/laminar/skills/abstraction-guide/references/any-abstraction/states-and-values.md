# States and values

Contents: 1. Valid states · 2. Who may change a state

## 1. Valid states

**Can the design hold a combination that can never be true?** *(extension)* (not asked by the review) For each field that is sometimes empty, ask in which state a business rule forbids it. The book shows a payment with 1 field for a transaction and 1 for an error, where "nothing stops a caller from reading the transaction ID of a payment that failed".

Normally a thing has 1 shape, and its state is 1 of its fields. A shape for each case earns its place only where a rule forbids the mix *and* something checks the shape, as a plug fits only its own socket. The mix is forbidden between 2 ends of which neither follows the other, such as *paid* and *failed* (a reading): "This works only when the language lets each valid case have its own type."

**In a schema, in a table and on a paper form, the cases are values in 1 thing**, because no compiler checks there which fields fit together. A shape for each case does not make the result more correct there, and only costs the reader. The owner refuses the wrong mix. A list of doors has a field for the side to which a door opens, and the kitchen has an open passage. Each entry says *door* or *passage*, and the one who keeps the list refuses a side beside *passage* (a reading).

A field that comes at a later step and then stays, such as the day of the return, needs no shape of its own. Neither does one that may be empty in every state, such as a note (a reading).

**Which 1 question does a closed set of values ask, and does each value answer it?** *(extension)* Say the 1 question of the whole set, and hold each value against it. Where the values answer 2 questions, give each question a set of its own, "each modeling one dimension the domain treats as mutually exclusive". Examples (a reading):

- The steps and the ends of 1 process, such as *in review*, *accepted* and *rejected*, answer 1 question, how far it is, and the reasons of a refusal answer why. Each of these is 1 set.
- A reading desk of a library that is *free*, *booked* or *at the window* answers 2 questions: whether somebody uses it, and where it stands.
- A course that is *full*, *has places*, *online* or *at the school* seems to have 1 set, but no 1 question fits all 4 values: the first 2 say whether somebody can still join, and the last 2 say how it is taught. So it can be *full* and *online* at once.
- Where the design must say which of 2 values wins, both are true at once, and the set asks 2 questions.
- A value that comes only because time passes, with no act, is no value of the set. *Overdue* follows from the last day of a loan and from today, so 1 owner works it out. The answer shows it beside the state, as *in time* or *overdue*. Nobody stores it, unless it is a copy for speed with a measured number, by section 2 of `../software/failures-and-io.md`.
- Where a hat shop sends some orders before they are paid and some after, the payment and the delivery each have a status. Where *sent* always follows *paid*, 1 status is right.

**The values of a closed set are data, and only the set names them.** (not asked by the review) What is said of a value stands beside the value. So where any number of the values can be there, or a new one can come, no type has a field and no table has a column for each of them. A price list with the columns *small*, *medium* and *large* holds the sizes a second time, and a new size needs a new column. Where each line names a size and its price, a new size is only 1 more line. Else the set is 1 decision in 2 places, by section 1 of `owners.md`. Where the thing needs each of them exactly 1 time and no new one can come, the fields stay, by section 1 of `../software/types.md` (a reading).

**Can a fact be missing, old or unknown?** *(extension)* (not asked by the review) Ask it of each fact that somebody else gives you, and write what the design shows and does then. 3 cases look alike (a reading):

- **Nobody knows the fact.** Nobody knows the age of a pipe in an old house. So the plan says *not known*, and not a year that somebody guessed, and the plumber looks before the wall is closed. A supplier sends a code that nobody here knows. That is *not known* too, so somebody must learn of it, and nobody goes on as if nothing had come.
- **A question got no answer.** That is a gap and no value, by section 1 of `failures-and-cost.md`.
- **An act got no answer.** That is *not known yet*, by section 2 of `acts.md`.

**Does an empty value need a reason?** *(extension)* (not asked by the review) In a closed set, *not known* is 1 of the values. Elsewhere a value can be empty, but an empty value tells no reason (a reading):

- Where the reason is known, the reader needs it and no other value tells it, it stands as a value beside the empty one: beside the empty weight of a statue stands *not weighed* or *fixed to the wall*.
- 1 reason for several values stands 1 time, on the thing, and does not make the values 1 type. A museum that has no tour and no lunch today says 1 time why it offers less, *strike*, and the tour and the lunch stay where they belong.
- A note that nobody wrote needs none.

**Behind a yes or no stands nearly always a category, so a design names the category and its values.** *(extension)* (not asked by the review) Which idea of the business is it? Make that idea a closed set, also with 2 values today, because "most flags turn out to be a category, and a category rarely stays at two values." *Heated: yes or no* on a floor plan is about how a room is heated: *radiator*, *floor* or *not at all*. What belongs to this rule (a reading):

- A better name for the yes or no does not help: "The variable name carries intent but the value carries none, so renaming fixes nothing."
- A yes or no for 1 point of a process, such as *packed*, is a value of the state of that process.
- A yes or no on whether an act is open is left out, by section 1 of `owners.md`.
- What stays is rare: "`isActive` and `isValid` describe a real state of the object, not a category."
- Ask it also of a free text in which people always write 1 of the same few words.

**Does a number say what it counts, and from when?** (not asked by the review) What people count or compare stays a number, such as the beds in a room. Its name or its type gives the unit, such as an amount of money with its currency. A span of time says from when it counts: *delivered more than 30 days ago*, and not *older than 30 days* (a reading).

## 2. Who may change a state

**Which rules must hold each time this changes, and where does each of them live?** List everything that changes it: what creates it, each act, and each second way in, such as an import, a nightly job or the tool of customer care. Where a rule lives in 2 of them, "move the decision behind one boundary, so it has a single home that callers depend on."

**Does the owner refuse a change that the rules forbid?** (not asked by the review) "No outside caller can then force a transition the rules forbid, because the transition can happen only inside the boundary." `Cakes` of a bakery offers *set the status to this value*. A page can then set a baked cake back to *ordered*. Better: `Cakes` offers *update the cake* and *cancel the cake*, and refuses both once the cake is in the oven. *Set the status* is safe where `Cakes` refuses each forbidden change, but the one outside must then know which status comes next. Where a change depends on the present state, write from which states it is allowed (a reading).

**Is the first state valid?** (not asked by the review) "The state an object starts with must be protected in the same way, so that no object is ever created in an invalid state." So say what must be there before the thing exists, such as at least 1 line in an order.

**What must always be true?** (not asked by the review) Name each "rule that must stay true whenever other code can see the object", and its owner. The stock of a hat shop is never below 0, whoever changes it.

**What never changes after it is written?** (not asked by the review) "where state does not need to change, making it immutable removes a whole category of error for free." The price on a paid order and a published version are examples. Say how a mistake in one is corrected, such as with a second entry (a reading). "Not every object can or should be immutable, because some genuinely model state that changes."

**Where is what comes from outside checked?** (not asked by the review) Once, where it comes in: "check once at the edge, then trust what flows past it". Check all of it, because "the boundary can never treat outside data as safe". A rule that needs the present state stays with the owner of that state (a reading).
