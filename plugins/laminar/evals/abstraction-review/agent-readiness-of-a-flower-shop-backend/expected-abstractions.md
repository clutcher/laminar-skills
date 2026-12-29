# agent-readiness-of-a-flower-shop-backend

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Agent readiness: the backend of the flower shop | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-18 | `document:/` | |
| `document:/executive-scorecard` | Executive scorecard | 20-22 | `document:/` | |
| `document:/repository-baseline` | Repository baseline | 24-26 | `document:/` | |
| `document:/pattern-consistency` | Pattern consistency | 28-30 | `document:/` | |
| `document:/pattern-consistency/ad-1-1-way-to-read-the-database` | AD-1 — 1 way to read the database | 32-36 | `document:/pattern-consistency` | New code reads the database through the query builder; the raw SQL files are legacy. |
| `document:/attention-and-doc-hygiene` | Attention and doc hygiene | 38-44 | `document:/` | |
| `document:/comment-hygiene` | Comment hygiene | 46-48 | `document:/` | |
| `document:/modularity-and-context-fit` | Modularity and context fit | 50-56 | `document:/` | |
| `document:/modularity-and-context-fit/src-common` | src/common/ | 58-65 | `document:/modularity-and-context-fit` | |
| `document:/modularity-and-context-fit/src-delivery-zones` | src/delivery/zones/ | 67-73 | `document:/modularity-and-context-fit` | |
| `document:/modularity-and-context-fit/src-orders` | src/orders/ | 75-79 | `document:/modularity-and-context-fit` | |
| `document:/modularity-and-context-fit/src-db` | src/db/ | 81-85 | `document:/modularity-and-context-fit` | |
| `document:/feedback-loops-and-guardrails` | Feedback loops and guardrails | 87-89 | `document:/` | |
| `document:/remediation-backlog` | Remediation backlog | 91-97 | `document:/` | |
| `design:/agents-md` | AGENTS.md | 42 | `document:/attention-and-doc-hygiene` | |
| `design:/docs-architecture-md` | docs/ARCHITECTURE.md | 43 | `document:/attention-and-doc-hygiene` | |
| `design:/docs-delivery-zones-md` | docs/delivery-zones.md | 44 | `document:/attention-and-doc-hygiene` | |
| `design:/src-shared-helpers-ts` | src/shared/helpers.ts | 54 | `document:/modularity-and-context-fit` | |
| `design:/src-delivery` | src/delivery/ | 55 | `document:/modularity-and-context-fit` | |
| `design:/src-checkout-handler-ts` | src/checkout/handler.ts | 56 | `document:/modularity-and-context-fit` | |
| `design:/place-order` | Place order | 56 | | |
| `design:/src-common-currency-ts` | src/common/currency.ts | 60 | `document:/modularity-and-context-fit/src-common` | |
| `design:/src-common-florist-holidays-ts` | src/common/florist-holidays.ts | 61 | `document:/modularity-and-context-fit/src-common` | |
| `design:/src-common-retry-ts` | src/common/retry.ts | 62 | `document:/modularity-and-context-fit/src-common` | |
| `design:/src-common-card-message-ts` | src/common/card-message.ts | 63 | `document:/modularity-and-context-fit/src-common` | |
| `design:/src-common-invoice-pdf-ts` | src/common/invoice-pdf.ts | 64 | `document:/modularity-and-context-fit/src-common` | |
| `design:/src-common-order-table-ts` | src/common/order-table.ts | 65 | `document:/modularity-and-context-fit/src-common` | |
| `design:/src-delivery-zones-north-ts` | src/delivery/zones/north.ts | 69 | `document:/modularity-and-context-fit/src-delivery-zones` | |
| `design:/src-delivery-zones-south-ts` | src/delivery/zones/south.ts | 70 | `document:/modularity-and-context-fit/src-delivery-zones` | |
| `design:/src-delivery-zones-east-ts` | src/delivery/zones/east.ts | 71 | `document:/modularity-and-context-fit/src-delivery-zones` | |
| `design:/src-delivery-zones-west-ts` | src/delivery/zones/west.ts | 72 | `document:/modularity-and-context-fit/src-delivery-zones` | |
| `design:/src-delivery-zones-centre-ts` | src/delivery/zones/centre.ts | 73 | `document:/modularity-and-context-fit/src-delivery-zones` | |
| `design:/src-orders-place-order-ts` | src/orders/place-order.ts | 77 | `document:/modularity-and-context-fit/src-orders` | |
| `design:/src-orders-cancel-order-ts` | src/orders/cancel-order.ts | 78 | `document:/modularity-and-context-fit/src-orders` | |
| `design:/src-orders-change-delivery-date-ts` | src/orders/change-delivery-date.ts | 79 | `document:/modularity-and-context-fit/src-orders` | |
| `design:/src-db-connection-pool-ts` | src/db/connection-pool.ts | 83 | `document:/modularity-and-context-fit/src-db` | |
| `design:/src-db-query-builder-ts` | src/db/query-builder.ts | 84 | `document:/modularity-and-context-fit/src-db` | |
| `design:/src-db-migrations` | src/db/migrations/ | 85 | `document:/modularity-and-context-fit/src-db` | |
| `design:/slice-1-tests-for-checkout` | Slice 1 — Tests for checkout | 95 | `document:/remediation-backlog` | |
| `design:/slice-2-split-helpers` | Slice 2 — Split helpers | 96 | `document:/remediation-backlog` | |
| `design:/slice-3-boundary-check` | Slice 3 — Boundary check | 97 | `document:/remediation-backlog` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| calls | `design:/src-checkout-handler-ts` | `design:/place-order` | 56 | calls Place order |
