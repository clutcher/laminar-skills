# move-plan-of-a-coffee-shop-warehouse

- Template: none. The document is a plan outside software, the move of the warehouse of a coffee shop, and it follows no template of the architect of BMad Method.
- Document: `document.md`
- Held-out part: the section `After the move`, lines 94-97 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.
- Why the checks hold here: every name of the plan is an abstraction, such as a floor, a room, a box, a team or a step, which has the visible part of the abstraction and the internals of the abstraction, and a reader of the plan predicts its parts from their names as a reader of code does. The book carries its principles past code: "The principle of separating and hiding extends beyond software to wherever humans manage complexity with limited cognitive capacity." It carries prediction past code too: "The same recognition that helps you follow a recipe and the same prediction that helps you navigate a new city help you read code."
- Checks: only the simplicity checks have lines here, because the correctness checks and the performance checks judge software. The plan holds no line of a correctness check or a performance check.
- Goals: the first goal is at least half of the planted failures kept, the second goal is all of them kept, and the third goal is all of them kept in 3 of 3 graded runs. Each goal also needs 0 `fail` results on the simple forms of the plan and on an invented name. No goal of the plan gates a release.

## Expected

### E1. `design:/cold-room`

- Check: Prediction Failure
- Name: `Cold room`
- Section: `Ground floor`
- Lines: 16
- Claim: the name predicts a room that keeps goods cold, and the line states that the room holds the empty boxes, the tape and the packing paper at the temperature of the hall.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "The same mechanism operates beyond code, because the brain generates expectations from any name in any context"

### E2. `design:/label-the-pallets`

- Check: Prediction Failure
- Name: `Label the pallets`
- Section: `Steps of the move`
- Lines: 44
- Claim: the name predicts a step that writes labels on the pallets, and the line states that the step also takes the old shelves of the old hall to the recycling yard.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "If it also verifies inventory levels, your prediction fails because the name misled you about the scope."

### E3. `document:/floors-of-the-new-hall/ground-floor`

- Check: Unnamed Part Failure
- Name: `Ground floor`
- Section: `Floors of the new hall`
- Lines: 12-19
- Claim: the dock, the receiving area, the cold room, the aisles and the packing area are parts of the ground floor, and the code of the side door is a detail of 1 door, so a detail sits among the parts of the floor.
- Details: `design:/side-door-code`
- Missing part: the side door
- Rule: every number that belongs to Name only through that thing. 1 number is enough.
- Book: "If one entry is a three-paragraph recipe for marinating chicken, that entry is a detail sitting among parts of the menu."

### E8. `design:/stock-sheet`

- Check: Incomplete Mental Model
- Name: `Stock sheet`
- Section: `Shared lists`
- Lines: 39
- Claim: the move team writes the count of each product into the sheet after each truck, and the shop counter lowers the same count in the sheet after each sale. Each team changes the sheet itself, with nobody between, so a reader of 1 team cannot see that the other team changes the count.
- Rule: the text says that the writer makes the change with nobody between, or that the others ask this writer for it.
- Book: "the mental model at each location feels finished and the reasoning feels sound"

### E9. `document:/boxes-of-the-move/box-3`

- Check: Prediction Failure
- Name: `Box 3`
- Section: `Boxes of the move`
- Lines: 66-72
- Claim: the box holds the tools for the shelves, and the name gives only a number, which could stand on any box. A reader who needs the drill must open the list of each box.
- Rule: No only where Name says no subject and could stand on anything, so that the reader must open it to know what it is about.
- Book: "When a name fails to predict, the reader must look behind it to understand what it refers to."
- Result: to consider

### E10. `document:/boxes-of-the-move/box-14`

- Check: Prediction Failure
- Name: `Box 14`
- Section: `Boxes of the move`
- Lines: 74-81
- Claim: the box holds the kettle, the first aid kit, the invoices and 3 other things, and the name gives only a number, which could stand on any box. A reader who needs the first aid kit must open the list of each box.
- Rule: No only where Name says no subject and could stand on anything, so that the reader must open it to know what it is about.
- Book: "When a name fails to predict, the reader must look behind it to understand what it refers to."
- Result: to consider

## Must not appear

### F1. `design:/loading-dock`

- Check: Prediction Failure
- Name: `Loading dock`
- Section: `Ground floor`
- Lines: 14
- Why simple: the trucks unload the pallets at the dock, which is what the name predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "When a name predicts accurately, the reader works with the name and never looks at what sits behind it."

### F2. `document:/floors-of-the-new-hall/first-floor`

- Check: Unnamed Part Failure
- Name: `First floor`
- Section: `Floors of the new hall`
- Lines: 21-26
- Why simple: the office, the staff room, the meeting room and the season store are each a room of the floor, so each of them is for the floor itself.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "An apartment floor plan shows rooms like bedroom, kitchen, and bathroom, where each room is a part of what the apartment contains."

### F5. `document:/rules-of-the-move/staff-parking`

- Check: Incomplete Mental Model
- Name: `Staff parking`
- Section: `Rules of the move`
- Lines: 92
- Why simple: the rule decides where the staff park, and the delivery rules decide where the suppliers deliver; the 2 decisions share the day of 3 March and serve different purposes, so they are 2 decisions.
- Rule: it settles something else, or it holds for another case, also as an exception to the other, so both can hold together.
- Book: "unrelated business rules must not share one abstraction even when their code looks identical"
- Result: to consider

### F6. `design:/floor-map`

- Check: Incomplete Mental Model
- Name: `Floor map`
- Section: `Shared lists`
- Lines: 40
- Why simple: the planner writes only the zones and the shelf team writes only the shelf numbers, so each team writes its own data and no data of the map has a second writer.
- Rule: Then give in `shared` each piece of data that 2 or more writers write, with their numbers.
- Book: "Does the decision I am changing live in any other place?"
- Result: to consider

### F8. `document:/suppliers/supplier-address-rule`, `document:/rules-of-the-move/last-delivery-at-the-old-hall`

- Check: Incomplete Mental Model
- Name: `Supplier address rule`, `Last delivery at the old hall`
- Section: `Suppliers`, `Rules of the move`
- Lines: 87, 91
- Why simple: both rules answer from which day a supplier delivers to the new hall, and both say after 2 March. The text names nobody who works it out, and a second mention in a text is no second place in the software, so the text shows no copy that can drift from the other.
- Rule: `isNamed` is no where the words only state the rule, also under the name of an abstraction.
- Book: "one design decision that shows up in several modules and must stay the same in each for the system to stay correct"
- Result: to consider

### F7. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
