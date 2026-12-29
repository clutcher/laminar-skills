# Failures and I/O in software

Contents: 1. When something fails inside · 2. Requests, and what they fetch

## 1. When something fails inside

**What happens inside when something fails?** (not asked by the review) "the code should *fail fast* instead of trying to recover in place." Work that stops says so: "a guard that rejects truly invalid input should signal that failure instead of returning in silence." 1 place turns a failure into the answer that people see: "the handler is the single place that turns a failure into a response".

- GraphQL has a place of its own for a gap: `errors` stand beside `data`, and 1 answer can bring both, the part that came and what is missing. A known no stays in `data` (a reading).
- What was refused of a change stands in its result, by section 2 of `../any-abstraction/acts.md` (a reading).
- A missing setting can take a default of the design, because "the missing value becomes a normal result instead of an exception". A missing fact cannot (a reading).

## 2. Requests, and what they fetch

**Where can 1 request bring all items?** The book calls the waste looped I/O: "a loop issues one I/O operation per item when a single batch operation would process all items at once." It needs no measurement: "Eliminating one I/O removes that known cost, even when no one can predict the absolute speed of the surrounding code."

- The loop is not always visible. A list of 50 orders whose resolver or whose page asks for the customer of each order is work over 50 items.
- Where 1 item can be refused alone, write what then happens to the others, by section 2 of `../any-abstraction/acts.md`.
- Where the other side takes only 1 item, ask who builds it. Your own people change it so that it takes many items, and 1 request is enough. That has a cost, because "batching adds infrastructure where no batch interface exists", but single requests in a loop stay a waste that you can take out. What somebody else builds and you cannot change may get single requests. They stand hidden behind an operation of your own that takes many items, so the callers stay the same when the other side offers more (a reading).
- 1 abstraction owns the requests to the other side, because "all four fixes work only when an abstraction owns the I/O."
- A calculation inside the program is no such waste at ordinary sizes, because "data movement is the measure". The book counts it at "a few million items", and far earlier where each item is compared with each.

**What else must be fetched to build this answer?** (not asked by the review) The waste hides behind a schema: "The conversion layer builds a complete object regardless of caller needs, and building it requires querying related data for every group of fields." A list of orders shows 3 fields, and the service loads each order with its lines, its customer and its payments. Where the client chooses the fields, 1 type is enough, and the service loads only what was asked. Elsewhere give the list a small answer that is named for its use, where people know this use as 1 thing, by section 1 of `../any-abstraction/parts.md`. Else let the page ask for the rest with a request of its own (a reading).

**Is a measured number behind each cache, copy or second store that is there for speed?** (not asked by the review) First take out the waste, because that seldom costs simplicity. Add more only where a measurement misses the number of section 4 of `../any-abstraction/failures-and-cost.md`, because "caching adds state to keep consistent". In a design, write the number and how it will be measured (a reading).
