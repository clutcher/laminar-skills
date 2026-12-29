# house-book-of-an-inn-with-a-shop

- Template: none. The document is the house book of an inn with guest rooms and a shop, and each section is 1 generic list.
- Document: `document.md`
- Held-out part: the sections `House keys` and `Washing and ironing`, lines 82-98 of `document.md`. Their expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.
- Checks: only Unnamed Part Failure has lines here, because each list tests whether its entries are direct parts of what its name says.

## Expected

### E1. `document:/shop-floor`

- Check: Unnamed Part Failure
- Name: `Shop floor`
- Section: `Shop floor`
- Lines: 30-39
- Claim: the 2 counters, the vegetable stand and the till are each a part of the shop floor. The 2 shelves are together the place for wine, which is a direct part of the floor and has no name.
- Details: `design:/red-wine-shelf`, `design:/white-wine-shelf`
- Missing part: the wine corner
- Ruling: D521 (x), 2 of 1 kind beside other parts are details of a direct part with no name.
- Book: "The name predicts the parts, but the details belong to a part it never names"
- Maintainer: not confirmed yet

### E2. `document:/known-problems`

- Check: Unnamed Part Failure
- Name: `Known problems`
- Section: `Known problems`
- Lines: 51-60
- Claim: the tap, the step and the wifi are each 1 problem, and an order number is no problem: it is a fact of the repair of the tap, so it is a detail of the first entry.
- Details: `design:/order-number-of-the-new-tap`
- Missing part: the repair of the dripping tap
- Ruling: D521 (cc), an entry that is only a small piece of a part does not pass.
- Book: "If the answer names something more specific, the operation belongs to that something rather than to the whole."
- Maintainer: not confirmed yet

### E3. `document:/stall-card`

- Check: Unnamed Part Failure
- Name: `Stall card`
- Section: `Stall card`
- Lines: 71-80
- Claim: the number, the goods, the size and the rent each say something of the stall, and the name and the phone number are 2 facts of the owner, so they are details of a person whom the card does not name as 1 thing.
- Details: `design:/name-of-the-stall-owner`, `design:/phone-number-of-the-stall-owner`
- Missing part: the stall owner
- Ruling: D521 (aa) and (bb), 2 facts of another thing are details of it, and its name is 1 of them.
- Book: "so a reader looking for its address finds four separate fields and no name to hold them under"
- Maintainer: not confirmed yet

## Must not appear

### F1. `document:/garden`

- Check: Unnamed Part Failure
- Name: `Garden`
- Section: `Garden`
- Lines: 10-18
- Why simple: the lawn, the orchard, the pond, the vegetable beds and the terrace are each a place in the garden, so each is a direct part of it.
- Ruling: D521 (t).
- Book: "An apartment floor plan shows rooms like bedroom, kitchen, and bathroom, where each room is a part of what the apartment contains."
- Maintainer: not confirmed yet

### F2. `document:/bed-of-room-3`

- Check: Unnamed Part Failure
- Name: `Bed of room 3`
- Section: `Bed of room 3`
- Lines: 20-28
- Why simple: the frame, the mattress, the sheet, the duvet and the pillows are each a direct part of the bed, which is what the name says.
- Ruling: D521 (r), whether an inner abstraction is a direct part is judged against the name as it stands.
- Book: "This role change confirms that belonging is always relative to the name"
- Maintainer: not confirmed yet

### F3. `document:/sewing-a-curtain`

- Check: Unnamed Part Failure
- Name: `Sewing a curtain`
- Section: `Sewing a curtain`
- Lines: 41-49
- Why simple: to measure, to cut, to press, to sew and to hang are each a step of making a curtain, so each is a direct part of the work.
- Ruling: D521 (t).
- Book: "An operation that belongs to what the boundary name describes is a *part* of the whole"
- Maintainer: not confirmed yet

### F4. `document:/safety-plan-of-the-summer-party`

- Check: Unnamed Part Failure
- Name: `Safety plan of the summer party`
- Section: `Safety plan of the summer party`
- Lines: 62-69
- Why simple: the lane, the ways out, the lost children and the first aid are each a part of the plan. The first aid is 1 entry alone, and it is the whole of its part.
- Ruling: D521 (cc), an entry that is alone and the whole of its part passes.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"
- Maintainer: not confirmed yet

### F5. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
