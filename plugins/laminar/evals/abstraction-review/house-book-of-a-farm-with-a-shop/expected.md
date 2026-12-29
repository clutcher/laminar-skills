# house-book-of-a-farm-with-a-shop

- Template: none. The document is the house book of a farm with guest rooms and a shop, and each section is 1 generic list.
- Document: `document.md`
- Held-out part: the sections `House keys` and `Washing and parking`, lines 99-115 of `document.md`. Their expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.
- Checks: only Unnamed Part Failure has lines here, because each list tests whether its entries are direct parts of what its name says.
- Borderline: `Parking permit` holds 1 fact alone of another thing, so by D521 (bb) it stands in no line, neither expected nor forbidden.

## Expected

### E1. `document:/garden`

- Check: Unnamed Part Failure
- Name: `Garden`
- Section: `Garden`
- Lines: 10-18
- Claim: the lawn, the orchard, the vegetable beds and the terrace are each a part of the garden, and the drain plug is a small piece of the pond, which the list does not name.
- Details: `design:/drain-plug-of-the-pond`
- Missing part: the pond
- Ruling: D521 (cc), an entry that is only a small piece of a part does not pass.
- Book: "that detail of the bathroom sits among parts of the apartment and breaks the principle"
- Maintainer: not confirmed yet

### E2. `document:/room-3`

- Check: Unnamed Part Failure
- Name: `Room 3`
- Section: `Room 3`
- Lines: 20-28
- Claim: the frame, the mattress, the sheet, the duvet and the pillows are all pieces of the bed, and no entry is a direct part of the room, so the reader finds the bed only by putting the 5 entries together.
- Details: `design:/slatted-frame`, `design:/mattress`, `design:/fitted-sheet`, `design:/duvet`, `design:/pillows`
- Missing part: the bed
- Ruling: D521 (cc), a list fails where every entry is a detail of 1 other thing and none describes the whole.
- Book: "The name predicts the parts, but the details belong to a part it never names"
- Maintainer: not confirmed yet

### E3. `document:/sewing-a-curtain`

- Check: Unnamed Part Failure
- Name: `Sewing a curtain`
- Section: `Sewing a curtain`
- Lines: 40-48
- Claim: to measure, to cut, to sew and to hang are each a step of making a curtain, and to thread the needle is a small piece of the sewing, so it is a detail of the step that stands after it.
- Details: `design:/thread-the-needle`
- Missing part: the sewing of the hems
- Ruling: D521 (cc), an entry that is only a small piece of a part does not pass.
- Book: "If the answer names something more specific, the operation belongs to that something rather than to the whole."
- Maintainer: not confirmed yet

### E4. `document:/safety-plan-of-the-summer-party`

- Check: Unnamed Part Failure
- Name: `Safety plan of the summer party`
- Section: `Safety plan of the summer party`
- Lines: 70-77
- Claim: the lane, the ways out and the lost children are each a part of the plan, and the small plasters are 1 thing in the box of the first aid, which the plan does not name.
- Details: `design:/small-plasters`
- Missing part: the first aid
- Ruling: D521 (cc), an entry that is only a small piece of a part does not pass.
- Book: "that detail of the bathroom sits among parts of the apartment and breaks the principle"
- Maintainer: not confirmed yet

## Must not appear

### F1. `document:/shop-floor`

- Check: Unnamed Part Failure
- Name: `Shop floor`
- Section: `Shop floor`
- Lines: 30-38
- Why simple: the 2 counters, the wine corner, the vegetable stand and the till are each a place on the shop floor, so each is a direct part of it.
- Ruling: D521 (t).
- Book: "An apartment floor plan shows rooms like bedroom, kitchen, and bathroom, where each room is a part of what the apartment contains."
- Maintainer: not confirmed yet

### F2. `document:/known-problems`

- Check: Unnamed Part Failure
- Name: `Known problems`
- Section: `Known problems`
- Lines: 50-59
- Why simple: the heading says a kind of text, and the tap, the step, the wifi and the door are each 1 problem, whatever thing each problem is about.
- Ruling: D521 (cc), a heading that says a kind of text describes each text of that kind.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"
- Maintainer: not confirmed yet

### F3. `document:/questions-that-guests-ask`

- Check: Unnamed Part Failure
- Name: `Questions that guests ask`
- Section: `Questions that guests ask`
- Lines: 61-68
- Why simple: the heading says a kind of text, and each entry is a question that guests ask. That the 4 questions are about 4 different things changes nothing.
- Ruling: D521 (cc), a heading that says a kind of text describes each text of that kind, whatever its subject.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"
- Maintainer: not confirmed yet

### F4. `document:/stall-card`

- Check: Unnamed Part Failure
- Name: `Stall card`
- Section: `Stall card`
- Lines: 79-87
- Why simple: the number, the goods, the size and the rent each say something of the stall, and the owner is the 1 entry that tells which person the stall is tied to.
- Ruling: D521 (b), the 1 field that tells which other thing the whole is tied to is a part.
- Book: "each field should be a part of what the class name describes, not a detail of a part"
- Maintainer: not confirmed yet

### F5. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
