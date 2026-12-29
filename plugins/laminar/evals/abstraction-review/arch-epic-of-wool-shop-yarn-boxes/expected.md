# arch-epic-of-wool-shop-yarn-boxes

- Template: `arch-epic`
- Document: `document.md`
- Held-out part: the sections `Story seam contracts` and `Data schema and migrations`, lines 47-79 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `document:/codebase-grounding/src-checkout`

- Check: Unnamed Part Failure
- Name: `src/checkout/`
- Section: `Codebase grounding`
- Lines: 34-39
- Claim: the classes of the folder differ by their role: 1 takes the requests, 1 does the work, and 2 store data. The 2 repositories are both for the storage, which no name in the folder says.
- Details: `design:/couponrepository`, `design:/deliveryslotrepository`
- Missing part: the storage
- Rule: Several lines become 1 part where they are pieces, ways or kinds of the same thing, and the reader must find the word for that thing.
- Book: "nothing in the folder names the part that a controller or a repository belongs to, which is an unnamed part failure"

### E2. `document:/component-and-state-flows/box-of-the-month`

- Check: Unnamed Part Failure
- Name: `Box of the month`
- Section: `Component and state flows`
- Lines: 84-91
- Claim: the yarn, the pattern and the needles are each a thing in the box, and the page count is only for the booklet, which no name in the list says.
- Details: `design:/booklet-page-count`
- Missing part: the booklet
- Rule: every number that belongs to Name only through that thing. 1 number is enough.
- Book: "If one entry is a three-paragraph recipe for marinating chicken, that entry is a detail sitting among parts of the menu."

### E3. `document:/component-and-state-flows/yarn-page`

- Check: Unnamed Part Failure
- Name: `Yarn page`
- Section: `Component and state flows`
- Lines: 93-101
- Claim: the gallery, the description and the button are each a part of the page. The thumbnail size and the zoom level only serve the gallery, which stands in the same list, so 2 details stand beside their own part.
- Details: `design:/thumbnail-size`, `design:/zoom-level`
- Missing part: the gallery, which stands in the same list
- Rule: Everything else stands lower, under the entry that it belongs to.
- Book: "Everything not named as a part is a detail that belongs inside one of those parts, leaving only parts visible at this abstraction level."

### E4. `document:/component-and-state-flows/delivery-of-a-box`

- Check: Unnamed Part Failure
- Name: `Delivery of a box`
- Section: `Component and state flows`
- Lines: 103-109
- Claim: the week and the drop-off place are each for the delivery itself. The van, the bike and the courier are all ways to deliver, which no name in the list says.
- Details: `design:/standard-van`, `design:/cargo-bike`, `design:/night-courier`
- Missing part: the ways to deliver
- Rule: Several lines become 1 part where they are pieces, ways or kinds of the same thing, and the reader must find the word for that thing.
- Book: "The name predicts the parts, but the details belong to a part it never names"

### E5. `document:/invariants-and-decisions/ad-6-the-orders-of-a-month-are-made-in-1-run/last-day-for-a-pause`, `document:/invariants-and-decisions/ad-8-a-subscriber-changes-a-subscription-without-the-help-desk/pause-deadline`

- Check: Incomplete Mental Model
- Name: `Last day for a pause`, `Pause deadline`
- Section: `AD-6 — The orders of a month are made in 1 run`, `AD-8 — A subscriber changes a subscription without the help desk`
- Lines: 126, 154
- Claim: both rules answer until which day a subscriber can pause the box of the next month: `Last day for a pause` says the 25th, and `Pause deadline` says the 28th, so the text contradicts itself, and a reader who follows 1 of them does not see that the other says something else.
- Rule: it settles the same, the 2 cases can meet, and it gives another answer there, so both can never hold together.
- Book: "A decision repeated in many places will drift over time"

## Must not appear

### F1. `document:/codebase-grounding/src-reviews`

- Check: Unnamed Part Failure
- Name: `src/reviews/`
- Section: `Codebase grounding`
- Lines: 41-45
- Why simple: the 3 classes have 3 roles: 1 takes the requests, 1 does the work and 1 stores the reviews. Each is alone in its role, so each is a part of the folder.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "Every folder, at any depth, stays consistent inside and hides its contents behind its name, which introduces a new abstraction level."

### F2. `document:/component-and-state-flows/gift-wrapping`

- Check: Unnamed Part Failure
- Name: `Gift wrapping`
- Section: `Component and state flows`
- Lines: 111-117
- Why simple: the paper colour, the tag shape and the bow shape each say how 1 piece of the wrapping looks. All 3 fit that choice in the same way, so none of them is a detail among parts.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"

### F3. `document:/invariants-and-decisions/ad-7-yarn-for-the-boxes-comes-from-1-spinning-mill`

- Check: Unnamed Part Failure
- Name: `AD-7 — Yarn for the boxes comes from 1 spinning mill`
- Section: `Invariants and decisions`
- Lines: 128
- Why simple: the 5 headings each tell a reader another thing on the decision, such as what was compared, what was chosen and what it costs, so each is a part of the decision.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "In both principles, the stopping criterion comes from the boundary name, not from an arbitrary size threshold."

### F4. `document:/invariants-and-decisions/ad-8-a-subscriber-changes-a-subscription-without-the-help-desk/restart-period`

- Check: Incomplete Mental Model
- Name: `Restart period`
- Section: `AD-8 — A subscriber changes a subscription without the help desk`
- Lines: 155
- Why simple: the rule decides how long a former subscriber can start again without a new form, and `Review invitation` decides when the shop asks for a review. The 2 rules share the 60 days and answer 2 questions.
- Rule: it settles something else, or it holds for another case, also as an exception to the other, so both can hold together.
- Book: "unrelated business rules must not share one abstraction even when their code looks identical"
- Result: to consider

### F5. `document:/invariants-and-decisions/ad-9-reviews-come-from-people-who-have-knitted-with-the-yarn/review-invitation`

- Check: Incomplete Mental Model
- Name: `Review invitation`
- Section: `AD-9 — Reviews come from people who have knitted with the yarn`
- Lines: 161
- Why simple: the rule decides when the shop asks for a review, and `Restart period` decides how long a former subscriber can start again without a new form. The 2 rules share the 60 days and answer 2 questions.
- Rule: it settles something else, or it holds for another case, also as an exception to the other, so both can hold together.
- Book: "unrelated business rules must not share one abstraction even when their code looks identical"
- Result: to consider

### F11. `document:/invariants-and-decisions/ad-10-a-box-costs-more-than-its-contents/price-of-a-box`

- Check: Incomplete Mental Model
- Name: `Price of a box`
- Section: `AD-10 — A box costs more than its contents`
- Lines: 167
- Why simple: the Price service works out the price of a box, and the order page only shows it. The text repeats the rule, and it names 1 owner of the decision.
- Rule: It is no too where the abstraction only shows, sends or uses the answer, or asks another one for it.
- Book: "one abstraction owns the decision, and every caller reaches it through that boundary"
- Result: to consider

### F12. `document:/invariants-and-decisions/ad-12-a-subscriber-reads-the-terms-before-the-first-box/price-on-the-order-page`

- Check: Incomplete Mental Model
- Name: `Price on the order page`
- Section: `AD-12 — A subscriber reads the terms before the first box`
- Lines: 179
- Why simple: the Price service works out the price of a box, and the order page only shows it. The text repeats the rule, and it names 1 owner of the decision.
- Rule: It is no too where the abstraction only shows, sends or uses the answer, or asks another one for it.
- Book: "one abstraction owns the decision, and every caller reaches it through that boundary"
- Result: to consider

### F13. `document:/invariants-and-decisions/ad-11-damaged-yarn-costs-the-subscriber-nothing/new-ball-for-a-damaged-ball`, `document:/invariants-and-decisions/ad-12-a-subscriber-reads-the-terms-before-the-first-box/free-replacement`

- Check: Incomplete Mental Model
- Name: `New ball for a damaged ball`, `Free replacement`
- Section: `AD-11 — Damaged yarn costs the subscriber nothing`, `AD-12 — A subscriber reads the terms before the first box`
- Lines: 173, 180
- Why simple: both rules answer until when a damaged ball is replaced free of charge, and both say 14 days after the delivery. The text names nobody who works it out, and a second mention in a text is no second place in the software, so the text shows no copy that can drift from the other.
- Rule: `isNamed` is no where the words only state the rule, also under the name of an abstraction.
- Book: "one design decision that shows up in several modules and must stay the same in each for the system to stay correct"
- Result: to consider

### F6. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets.
