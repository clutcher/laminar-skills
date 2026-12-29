# The boundary

Contents: 1. Encapsulation: what the boundary hides and shows · 2. Encapsulation: leaks · 3. Change that you expect · 4. A choice and its reason

## 1. Encapsulation: what the boundary hides and shows

**What should this boundary hide?** (not asked by the review) Ask it first, because "hidden details cannot become dependency targets". What others can see, they build on, and you can no longer change it alone. The book has 2 everyday boundaries: "Steering wheels and pedals hide the complexity of the engine and brakes from drivers", and "Restaurant kitchens hide cooking processes from diners".

**What do others need from it?** (not asked by the review) Show that and no more: "exposing only what they need to interact with it." Check also that the answer they need is there, because else they work it out again themselves.

**What does an answer silently depend on?** *(extension)* (not asked by the review) Examples are the country, the time of day or the person who is signed in. "When a function reads state that another part of the system can change, it depends on that part, but its signature cannot show that link." A tea shop shows prices for the country of the visitor. The nightly price list has no visitor, so nobody knows whose prices it holds. So the one who asks names the country, or 1 abstraction owns it. What holds for all that passes a boundary, such as who is signed in, is said 1 time for the whole boundary (a reading).

**Do people come to this boundary with 2 different questions?** (not asked by the review) Where each value alone finds the same 1 thing, they are 2 ways to reach it and 2 questions, each with its own plain input. A library finds a reader by the number of the card *or* by the email address. Where 1 person narrows 1 list by several values, which can also come together, all of them are 1 question, also where somebody gives only 1. A wine shop narrows its wines by the country and the color (a reading).

**Who relies on what this boundary shows today?** (not asked by the review) Before you change it, name them and what they get afterwards, because "you must track which other parts of the system depend on what you are changing". Before a door moves, ask who goes through it.

Example, a flower shop: `Orders` holds what a customer bought, and `Delivery` plans the vans.

- First draft: `Delivery` offers *set the date and the status of a delivery*. To move a delivery, `Orders` must know that a van is loaded at 6, that a loaded delivery cannot move and which status comes next. When `Delivery` starts to load at 5, `Orders` still allows a change that comes too late.
- Better: `Delivery` offers *which dates are open for this delivery* and *update this delivery*. The second answers *updated*, or *refused* with the reason. The loading time and the statuses are hidden, and `Orders` knows only dates and answers.

## 2. Encapsulation: leaks

**Must somebody outside know a rule of the inside to use this correctly?** (not asked by the review) Then a detail has leaked: "when the caller must hold knowledge about internal rules to use an object correctly, those rules belong behind a boundary that enforces them." The result can also be wrong: "When details leak past a boundary, they make invalid states reachable, so a caller can build something the abstraction should never allow."

There are 3 kinds of leak (a reading):

- **A rule of the inside**, such as the loading time of the van. In an apartment whose bathroom lies behind a bedroom, a guest must know who sleeps.
- **The words or the shape of another system.** `Payments` of a hat shop gives back `DECLINED_51`, the code of its provider. The checkout, the order page and customer care must now all know what 51 means, and a second provider has other codes.
- **How the inside works.** The monthly report reads the list of `Delivery` by itself, so `Delivery` can no longer change the list alone.

**How do I close it?** (not asked by the review) Let the boundary speak of what the one outside wants, and translate inside. The book describes a fix that "replaces infrastructure vocabulary with domain vocabulary". So `Payments` answers *paid*, *card refused* or *not known yet*. For a rule, let the boundary answer the question or refuse the act.

Not each thing that others see is a leak. A date, a price and a reason are what they came for (a reading).

## 3. Change that you expect

**"if this behavior changes next year, where will that change happen?"** *(extension)* (not asked by the review) Prepare only for a change that you expect with a reason, because "Code benefits from this step only when variation is observed or reasonably expected". A tea shop that has signed with a second payment provider needs 1 boundary for both, "so that new behavior comes through new code rather than through editing."

- **Which change do you expect?** "When your experience does not cover the domain, ask stakeholders about their roadmap, and apply this thinking where you expect change in the next one to three years."
- **Which part depends on somebody outside?** Expect change there also with no plan for it: "some change is reasonably expected even when none is listed, because a domain depends on outside parties it does not control." Examples are a payment provider, a carrier and a tax office.
- **Is a smaller change enough?** "Even where change is expected, check whether the minimum fix already solves the cognitive failure."

## 4. A choice and its reason

**Why this boundary, and which other one did I set aside?** *(extension)* (not asked by the review) A finished design does not say "why someone hid this detail, chose that name, or rejected the other option." So write 1 or 2 sentences for each choice that had a real alternative: what each option costs, and what decided. A family keeps the wall that carries the house, although it cuts the living room, and writes down why, so nobody plans to remove it next year.

**Do 2 qualities really conflict?** *(extension)* (not asked by the review) Most conflicts "are design problems that disappear once you move the boundary to the right place or measure where the time actually goes." So try both before you give up a quality.

**What do I give up, where does it stay, and what ends it?** *(extension)* (not asked by the review) With a real conflict or a deadline, "you know what you trade, you keep the effect in one place, and you write down the reason for the people who read the code later." A cheese shop opens in 3 weeks, so a person types the orders of its 1 partner by hand. That stands inside `Partner orders`, all others see a normal order, and the text names the reason and the day on which it is looked at again.
