# house-book-of-a-farm-with-a-shop, held-out part

## Expected

### H-E1. `document:/washing-and-parking`

- Check: Unnamed Part Failure
- Name: `Washing and parking`
- Section: `Washing and parking`
- Lines: 108-115
- Claim: to sort and to wash belong to the linen, and to open the barrier and to paint the bays belong to the car park. The 2 things have nothing in common, so the name only joins them with a word.
- Details: `design:/sort-the-linen`, `design:/wash-the-linen`, `design:/open-the-barrier`, `design:/paint-the-parking-bays`
- Details: `design:/sort-the-linen`, `design:/wash-the-linen`
- Details: `design:/open-the-barrier`, `design:/paint-the-parking-bays`
- Missing part: the linen; the car park
- Ruling: D521 (cc), a name that joins unrelated things does not pass.
- Book: "When an abstraction groups unrelated behavior, naming becomes impossible because the operations inside do not belong together."
- Maintainer: not confirmed yet

## Must not appear

### H-F1. `document:/house-keys`

- Check: Unnamed Part Failure
- Name: `House keys`
- Section: `House keys`
- Lines: 99-106
- Why simple: to cut, to hand out, to take back and to replace are each an operation on the keys, which is the thing that the list names.
- Ruling: D521 (cc), a list whose name says a thing passes with the operations on that thing.
- Book: "An operation that belongs to what the boundary name describes is a *part* of the whole"
- Maintainer: not confirmed yet
