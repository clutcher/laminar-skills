---
title: "Agent readiness: the backend of the flower shop"
template: agent-readiness
status: draft
---

# Agent readiness: the backend of the flower shop

## Table of Contents

- [Executive scorecard](#executive-scorecard)
- [Repository baseline](#repository-baseline)
- [Pattern consistency](#pattern-consistency)
- [Attention and doc hygiene](#attention-and-doc-hygiene)
- [Comment hygiene](#comment-hygiene)
- [Modularity and context fit](#modularity-and-context-fit)
- [Feedback loops and guardrails](#feedback-loops-and-guardrails)
- [Remediation backlog](#remediation-backlog)

## Executive scorecard

Verdict: Friction. Patterns: Friction. Docs: Broken. Comments: Adequate. Modularity: Friction. Feedback loops: Adequate. The first slice adds the tests of checkout.

## Repository baseline

The backend of the flower shop has about 42,000 lines in 1 language, with unit tests and a linter in CI. The hot folders are `src/checkout/`, `src/delivery/` and `src/shared/`. The team says the folder `src/legacy-import/` is frozen.

## Pattern consistency

The repository reads the database in 2 ways: through the query builder in `src/db/` and through raw SQL strings in 9 files.

### AD-1 — 1 way to read the database

- **Binds:** all
- **Prevents:** 2 ways of reading 1 table that an agent copies at random.
- **Rule:** New code reads the database through the query builder; the raw SQL files are legacy.

## Attention and doc hygiene

| File | Tokens | Issue | Action |
|---|---|---|---|
| `AGENTS.md` | 3,100 | restates the scripts of the package file | trim |
| `docs/ARCHITECTURE.md` | 2,400 | lists the release steps and the on-call rota, and holds no word on the architecture | consolidate |
| `docs/delivery-zones.md` | 900 | matches the code | keep |

## Comment hygiene

Most comments state why. About 60 comments in `src/checkout/` narrate the next line, and they can go.

## Modularity and context fit

| Path | Description | Call |
|---|---|---|
| `src/shared/helpers.ts` | validates orders, formats invoices and saves orders to the database | split |
| `src/delivery/` | holds the delivery slots, the courier booking and the delivery tracking | leave |
| `src/checkout/handler.ts` | the 1 HTTP handler of checkout: reads the cart id from the request and calls Place order | leave |

### `src/common/`

- `src/common/currency.ts`: converts prices between euros and pounds.
- `src/common/florist-holidays.ts`: lists the days on which each partner florist is closed.
- `src/common/retry.ts`: tries a failed HTTP call 3 times.
- `src/common/card-message.ts`: cuts the message of a flower card to 200 characters.
- `src/common/invoice-pdf.ts`: renders an invoice as a PDF file.
- `src/common/order-table.ts`: reads and writes the rows of the order table.

### `src/delivery/zones/`

- `src/delivery/zones/north.ts`: the postcodes, the delivery fee and the courier of the north zone.
- `src/delivery/zones/south.ts`: the postcodes, the delivery fee and the courier of the south zone.
- `src/delivery/zones/east.ts`: the postcodes, the delivery fee and the courier of the east zone.
- `src/delivery/zones/west.ts`: the postcodes, the delivery fee and the courier of the west zone.
- `src/delivery/zones/centre.ts`: the postcodes, the delivery fee and the courier of the centre zone.

### `src/orders/`

- `src/orders/place-order.ts`: checks the cart, takes the payment and creates the order.
- `src/orders/cancel-order.ts`: releases the slot of the florist and refunds the payment.
- `src/orders/change-delivery-date.ts`: moves the delivery of an order to another free slot.

### `src/db/`

- `src/db/connection-pool.ts`: opens the connections to the database and reuses them.
- `src/db/query-builder.ts`: builds the SQL text of a query from its parts.
- `src/db/migrations/`: holds the scripts that change the tables, 1 per release.

## Feedback loops and guardrails

The unit tests run in 40 seconds. No test covers checkout end to end. The rule "never import from `src/legacy-import/`" stands only in `AGENTS.md`, and a boundary check in the linter can hold it.

## Remediation backlog

| Slice | Target | Test gate | Verify |
|---|---|---|---|
| Slice 1 — Tests for checkout | adds end-to-end tests of placing an order with a card and with a gift card | the new tests pass | `scripts/test checkout` |
| Slice 2 — Split helpers | moves the invoice formatting out of `src/shared/helpers.ts`, and renames every test file of the repository to a new name pattern | the unit tests pass | `scripts/test` |
| Slice 3 — Boundary check | adds a linter rule that refuses an import from `src/legacy-import/` | the linter passes | `scripts/lint` |
