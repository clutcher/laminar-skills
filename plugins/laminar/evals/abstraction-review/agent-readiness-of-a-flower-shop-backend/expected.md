# agent-readiness-of-a-flower-shop-backend

- Template: `agent-readiness`
- Document: `document.md`
- Held-out part: the section `Remediation backlog`, lines 91-97 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `design:/src-shared-helpers-ts`

- Check: Prediction Failure
- Name: `src/shared/helpers.ts`
- Section: `Modularity and context fit`
- Lines: 54
- Claim: the name `helpers` predicts nothing a reader can use, and the line states that the file validates orders, formats invoices and saves orders, so a reader must read the file to find any of the 3.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "a class named `Helper` that handles validation, formatting, and persistence forces readers to examine every method to find what they need."

### E2. `design:/docs-architecture-md`

- Check: Prediction Failure
- Name: `docs/ARCHITECTURE.md`
- Section: `Attention and doc hygiene`
- Lines: 43
- Claim: the name predicts a document of the architecture, and the line states that the file lists the release steps and the on-call rota and holds no word on the architecture.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "The same naming requirement applies at every scale where boundaries exist, from variables to modules."

### E3. `document:/modularity-and-context-fit/src-common`

- Check: Unnamed Part Failure
- Name: `src/common/`
- Section: `Modularity and context fit`
- Lines: 58-65
- Claim: the prices in 2 currencies and the second try of a call serve any part of the shop. The holidays of the florists, the message on a card, the invoice and the table of the orders each belong to 1 part of the shop, and no name in the folder says any of these parts.
- Details: `design:/src-common-florist-holidays-ts`, `design:/src-common-card-message-ts`, `design:/src-common-invoice-pdf-ts`, `design:/src-common-order-table-ts`
- Missing part: the florists; the flower cards; the invoices; the orders
- Rule: every number that belongs to Name only through that thing. 1 number is enough.
- Book: "Each file at the root is a detail of one of these parts, so every class belongs inside the module named after its part."

## Must not appear

### F1. `design:/src-delivery`

- Check: Prediction Failure
- Name: `src/delivery/`
- Section: `Modularity and context fit`
- Lines: 55
- Why simple: the delivery slots, the courier booking and the delivery tracking are parts of delivery, so the folder name tells a reader where the delivery code lives.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "Module names encapsulate capabilities: a `payments` module tells you where payment-related code lives without looking inside."

### F2. `design:/src-checkout-handler-ts`

- Check: Prediction Failure
- Name: `src/checkout/handler.ts`
- Section: `Modularity and context fit`
- Lines: 56
- Why simple: the general name `handler` stands under the specific folder `checkout`, and the 2 names together predict the request handler of checkout, which is what the line states.
- Rule: "The outer name gives context to the inner one", so read both names together.
- Book: "The rule is not that general method names are bad, but that the class and method together must give readers enough to predict the result."

### F5. `document:/modularity-and-context-fit/src-orders`

- Check: Unnamed Part Failure
- Name: `src/orders/`
- Section: `Modularity and context fit`
- Lines: 75-79
- Why simple: the 3 files place, cancel and move an order, so each of them is 1 thing that the shop does with an order, which is what the folder name describes. The folder `src/db/` below holds the parts of a technical thing, and that is no failure of this folder, because each folder holds its own abstraction level.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "Paths can stay business for many folders, turn technical early, or alternate."

### F6. `document:/modularity-and-context-fit/src-db`

- Check: Unnamed Part Failure
- Name: `src/db/`
- Section: `Modularity and context fit`
- Lines: 81-85
- Why simple: the connections, the text of the queries and the changes of the tables are each a part of the access to the database that the folder name describes. The folder `src/orders/` above holds the steps of the business, and that is no failure of this folder, because each folder holds its own abstraction level.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "Every folder, at any depth, stays consistent inside and hides its contents behind its name, which introduces a new abstraction level."

### F4. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
