# APIs and modules

Contents: 1. What an API or an event shows · 2. What a module and a class show

## 1. What an API or an event shows

**What does an API or an event show of what stands behind it?** (not asked by the review) It is a boundary, so it has types of its own, as in the book "`PublicOrder` stands in for the hidden `Order`, so other modules depend on the exposed shape, not the domain object." This has a cost and a gain: "The extra mapping into a separate set of classes is the price of the boundary, and it lets each module change its own classes without breaking the other." Write for each such type which hidden thing it shows and who owns the rules of that thing. A type at the edge may copy the answer of another system, as long as it stays at the edge (a reading).

**Where does the contract stand?** (not asked by the review) In 1 place, because a second copy goes out of date. Where that is a file beside the document, the document names each operation, what it is for and which abstraction owns its rules, and points to the file for the fields (a reading).

**What does a reader miss when this is an event?** (not asked by the review) After an event, "other registered classes react to the event without the service naming any of them. Those unseen reactions never enter the mental model". So "events earn their place only when their benefit outweighs that cost: many classes react, and each belongs to a different part of the system." Where 1 part reacts and the work depends on it, a direct request shows it (a reading): `Checkout` asks `Stock` to reserve the cheese.

## 2. What a module and a class show

**Which operations of a class count for its name?** (not asked by the review) The public ones: "the class name predicts what it exposes, not what it hides." A hidden one still needs a name that predicts what it does. The steps of a workflow and the entries of a list must all be parts.

**What may other modules use, and what stops them from using the rest?** (not asked by the review) "each module must declare which classes belong to its public contract and which stay hidden inside." Write that short list. Then name what holds the boundary, such as the visibility of the language or a test that reads the imports, because without it "folder layouts stay as convention that any developer can break with a single import".

**Is each folder true to its name?** "Each folder must follow SLAP, not the order of business and technical naming across folders." So `orders/discount/rest` is right.

**Will a reader know the pattern?** (not asked by the review) A known layout costs less than an invented one: "What limits comprehension is the number of folders that require novel decisions, not the total depth of the structure." 1 known way divides a module into "the application itself, everything that uses it, and everything it needs to work." There "The domain states what it needs", so the rules of an order do not depend on the store.

**Do 2 services need to run apart?** (not asked by the review) Modules in 1 program give "the organizational benefits of modular design without the operational cost of distributing code across networks." So name what the 2 sides gain by running apart (a reading).
