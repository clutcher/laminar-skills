# The parts

Contents: 1. SLAP: the parts of what the name describes · 2. A part of it, or beside it · 3. Too much for a reader, and when to stop

Decide what exists before you write any detail. Each abstraction starts as a decision: "which part of the system should exist on its own." For each one, "you decide three things: what belongs inside it, what its boundary exposes, and what its name tells the reader."

## 1. SLAP: the parts of what the name describes

**What are the parts of this name?** List them before any detail: "the practitioner starts from the name and asks what should exist inside." The book lists the parts of canceling an order: "validate, refund, restore inventory, and update status". "Everything not named as a part is a detail that belongs inside one of those parts". Then do the same inside each part: "The full fix applies extraction recursively". The sink is a detail of the apartment and a part of the kitchen. Go down as far as somebody else has to build from your text (a reading).

**Does each entry belong to what the name describes?** Ask it of each step, of each thing that an answer gives and of each thing that an input takes. An entry that clearly does needs no more analysis. Where you are not sure, ask what it is for: "If the answer names something more specific, the operation belongs to that something rather than to the whole." In *Place an order* of a toy shop, *call the bank again after 10 seconds* is for charging the payment, so it is a detail of that part. Where that part has no name in the list, name it, because else each reader "has to find the unnamed part again from scratch".

**An entry that describes neither the named thing nor a part of it stands on its own**, under its own name. Look at what the entry describes, and never at who uses it or when they need it. The book warns that "existing abstractions grow because the new abstractions that should exist are never created." What belongs to this rule (a reading):

- To have to do with the named thing is not enough: the opening hours hang on a shelf, and they describe the library.
- A wide name draws such things in: gift cards hold a balance, which the name `Products` of a tea shop does not predict, so they stand beside it and not in it.
- Where several entries describe 1 thing that has no name yet, name that thing.
- One more fact of the same thing stays with it, such as the price of a tea, by section 2.
- The name itself can be a use, where people who hear only the name can say what stands there. The delivery sheet of a driver has the address, the time and the amount to collect. A name that could take any fact of a thing, such as its page, is no such use, and facts that share an input are none either, by section 2.
- The same holds for an input: *Reserve a table* takes the evening and the guests, and not whether somebody wants news by letter.

**The name of a thing promises a thing that people know.** (not asked by the review) To ask, to look for, to compare and to show are acts, and none of them is a thing that holds its answers. So give each question an entry of its own, and name the answer for what comes back, by section 3 of `../software/operations.md`: who asks a tea shop to compare 2 teas gets 2 teas with their prices, and no *tea comparison*. 2 things are right too (a reading):

- the outcome of an act that people know as a thing, such as an *estimate* or an *inspection*
- a plain form of the data whose name says what it holds, such as 1 part of a long list, the prices of a day or the result of a change

**2 answers stay 2**, as 2 sheets on 1 board do. (not asked by the review) That somebody wants both at the same moment, or that both would tell of the same gap, is no reason for a thing around them. The same input is none either, by section 2. They may still travel in 1 request, each under its own name (a reading).

**Values that make sense only together, and that people know as 1 thing, get 1 name, also where they are only 2.** The day of arrival and the day of departure are 1 *stay*, and each of them alone tells a hotel little. Values that are merely sent together, such as the stay and the wish for breakfast, are no such thing. Where 1 value holds only for another one in the same answer, both stand under 1 name: a fare holds for 1 day, so it never stands beside a day for which it does not hold (a reading).

**Would a reader who knows only the names look for it here?** Under *Ways to pay*, card and invoice belong, and *refund* does not, because "belonging is always relative to the name". Where no name leads to a thing, give it a name of its own (a reading).

**By what do the outermost names divide the whole?** (not asked by the review) A shop can be divided by what it does, such as `Catalog`, `Orders` and `Delivery`, or by kind of work, such as `Screens`, `Rules` and `Storage`. Choose 1 on purpose and say why. Many layouts are right: "multiple valid arrangements satisfy both principles."

**Do the headings of my text pass these questions too?** The document and the thing that it describes are 2 wholes (a reading), and "This principle applies to any named whole and not only to code". A sound design can still have a section *Overview* that holds the only rule on refunds.

## 2. A part of it, or beside it

**What somebody only owns, wrote or made is no part of that person, nor of their account.** (not asked by the review) The orders and the letters of a customer stand beside the customer, and the apartment of a family stands beside the family. An account has only what its name promises as its parts: the entries of a bank account are parts of it, and the bookings of an account at a hotel stand beside it. A value that describes the person stays with the person, such as the name, the address, the day of birth and, in the book, the loyalty points (a reading).

**What does this fact describe?** (not asked by the review) A fact stands on the thing that it describes, as in the book "`status` and `total` are properties of the order". This holds also where the answer differs for each person who asks, such as the price for a member. What a person says of the thing or does with it, such as the rating of a reader or the progress of a student in a course, is true only of both together, by the next question. Facts that need the same input are not 1 thing because of that: the months when a bird is there and the law that protects it both need the country, and each stands on the bird, for the country that the question names. A type holds only what its name describes. A thing may name another one that it is tied to: a repair names its mechanic, and the phone number stands at the mechanic. For what somebody may do with a thing, section 1 of `owners.md` says where the answer stands (a reading).

**Is it true only of 2 things together?** (not asked by the review) Then it is a thing of its own and names both, such as a line that says how much of 1 tea is in 1 order. It stands inside 1 of them only where the name of that one describes it, and a line is a part of its order. A list of keys names the people and the apartment, and it is a part of neither. What somebody names only to ask is no such second thing (a reading).

## 3. Too much for a reader, and when to stop

**Can a reader take it in?** (not asked by the review) 3 questions of the table in `SKILL.md` look for this, and each has its repair:

- Too many things at once: hide more. Who brings a watch for repair needs a day and a price, and not the steps of the workshop.
- No groups: give the groups names. 40 lines of a plan for moving house become *fill the boxes*, *carry* and *set up*.
- A condition inside a condition: name the second one. *Refund a tea if it is closed and still fresh, unless it came damaged* becomes *refund a tea that can be sold again or came damaged*.

**When do I stop?** (not asked by the review) Where each entry is a part of what the name describes and a reader takes them in as 1 thing. No count of parts is a limit: "the stopping criterion comes from the boundary name, not from an arbitrary size threshold." 8 parts under a name that covers them all are simpler than 4 groups of 2 "where the reader must navigate between them to understand one behavior".

**Is it hard because the work itself is hard?** *(extension)* (not asked by the review) "accidental complexity can be eliminated through better abstractions, while essential complexity can only be organized within the best structure the principles achieve." A price that depends on 10 things needs all 10. The sign is that each try still takes all of them, or "gives the group a name that does not fit." Then group the rules by what they are about, explain the domain in words, and stop.
