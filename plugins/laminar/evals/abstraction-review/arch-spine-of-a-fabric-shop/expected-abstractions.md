# arch-spine-of-a-fabric-shop

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Architecture spine: the online fabric shop | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-18 | `document:/` | |
| `document:/context-and-inherited-invariants` | Context and inherited invariants | 20-27 | `document:/` | |
| `document:/context-and-inherited-invariants/inv-1` | INV-1 | 27 | `document:/context-and-inherited-invariants` | A customer never gets 2 pieces where they ordered 1 length |
| `document:/design-paradigm-and-boundaries` | Design paradigm and boundaries | 29-39 | `document:/` | |
| `document:/invariants-and-decisions` | Invariants and decisions | 41 | `document:/` | |
| `document:/invariants-and-decisions/ad-1-what-can-be-cut-from-a-roll` | AD-1 — What can be cut from a roll | 43-47 | `document:/invariants-and-decisions` | The Fabric Service refuses a cut that leaves less than 50 centimetres on the roll. The Web shop shows the longest cut that the Fabric Service gives. |
| `document:/invariants-and-decisions/ad-2-the-price-of-a-large-order-at-a-mill` | AD-2 — The price of a large order at a mill | 49-53 | `document:/invariants-and-decisions` | The Mill Gateway takes 8 percent off the price of an order above 40 metres before it sends the order to the mill. The Order Service does not know this price. |
| `document:/invariants-and-decisions/ad-3-the-words-of-the-mills` | AD-3 — The words of the mills | 55-59 | `document:/invariants-and-decisions` | The Mill Gateway turns the colour code of a mill into our colour name, by the table that the Fabric Service keeps. |
| `document:/main-flows` | Main flows | 61 | `document:/` | |
| `document:/main-flows/place-an-order` | Place an order | 63-80 | `document:/main-flows` | |
| `document:/main-flows/order-a-sample` | Order a sample | 82-94 | `document:/main-flows` | |
| `document:/main-flows/show-a-page-of-fabrics` | Show a page of fabrics | 96-108 | `document:/main-flows` | |
| `document:/main-flows/import-a-price-list` | Import a price list | 110-112 | `document:/main-flows` | |
| `document:/contract-index` | Contract index | 114-148 | `document:/` | |
| `document:/structural-seed-and-operations` | Structural seed and operations | 150-155 | `document:/` | |
| `document:/explicitly-deferred-decisions` | Explicitly deferred decisions | 157-159 | `document:/` | |
| `document:/open-questions` | Open questions | 161-163 | `document:/` | |
| `design:/okr-1` | OKR-1 | 26 | `document:/context-and-inherited-invariants` | |
| `design:/web-shop` | Web shop | 35, 47, 69, 86, 98, 102, 116 | `document:/design-paradigm-and-boundaries` | |
| `design:/order-service` | Order Service | 36, 53, 65, 70 | `document:/design-paradigm-and-boundaries` | |
| `design:/fabric-service` | Fabric Service | 37, 47, 59, 71, 87, 98, 103 | `document:/design-paradigm-and-boundaries` | |
| `design:/mill-gateway` | Mill Gateway | 38, 53, 59 | `document:/design-paradigm-and-boundaries` | |
| `design:/price-list-import` | Price list import | 39, 112 | `document:/design-paradigm-and-boundaries` | |
| `design:/web-shop/search-index` | search index | 98 | `design:/web-shop` | |
| `design:/get-fabrics-code-price` | GET /fabrics/{code}/price | 105 | | |
| `design:/fabric` | Fabric | 120-124 | | |
| `design:/fabric/code` | code | 121 | `design:/fabric` | |
| `design:/fabric/name` | name | 122 | `design:/fabric` | |
| `design:/fabric/availability` | availability | 123 | `design:/fabric` | |
| `design:/fabric/washing` | washing | 124 | `design:/fabric` | |
| `design:/fabricavailability` | FabricAvailability | 128-136 | | |
| `design:/fabricavailability/in-store` | IN_STORE | 129-130 | `design:/fabricavailability` | |
| `design:/fabricavailability/woven-to-order` | WOVEN_TO_ORDER | 131-132 | `design:/fabricavailability` | |
| `design:/fabricavailability/sold-out` | SOLD_OUT | 133-134 | `design:/fabricavailability` | |
| `design:/fabricavailability/missing-in-the-answer` | MISSING_IN_THE_ANSWER | 135-136 | `design:/fabricavailability` | |
| `design:/fabricwashing` | FabricWashing | 140-146 | | |
| `design:/fabricwashing/machine-warm` | MACHINE_WARM | 141 | `design:/fabricwashing` | |
| `design:/fabricwashing/machine-cold` | MACHINE_COLD | 142 | `design:/fabricwashing` | |
| `design:/fabricwashing/by-hand` | BY_HAND | 143 | `design:/fabricwashing` | |
| `design:/fabricwashing/dry-cleaning-only` | DRY_CLEANING_ONLY | 144 | `design:/fabricwashing` | |
| `design:/fabricwashing/unknown` | UNKNOWN | 145-146 | `design:/fabricwashing` | |
| `design:/evening-count` | Evening count | 154 | `document:/structural-seed-and-operations` | |
| `design:/roll-labels` | Roll labels | 155 | `document:/structural-seed-and-operations` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| writes | `design:/price-list-import` | `design:/fabric-service` | 39 | reads the price list of a mill into the Fabric Service |
| reads | `design:/web-shop` | `design:/fabric-service` | 47 | The Web shop shows the longest cut that the Fabric Service gives |
| reads | `design:/mill-gateway` | `design:/fabric-service` | 59 | by the table that the Fabric Service keeps |
| depends | `design:/order-service` | `design:/fabric-service` | 65 | The Order Service creates an order only after the Fabric Service has reserved the length |
| calls | `design:/web-shop` | `design:/order-service` | 72 | place the order |
| calls | `design:/order-service` | `design:/fabric-service` | 73 | reserve the length on a roll |
| calls | `design:/web-shop` | `design:/fabric-service` | 88 | take 1 sample out of the drawer |
| owns | `design:/web-shop` | `design:/web-shop/search-index` | 98 | The Web shop has the names and the pictures in its own search index |
| reads | `design:/web-shop` | `design:/fabric-service` | 98 | the price comes from the Fabric Service |
| calls | `design:/web-shop` | `design:/fabric-service` | 105 | GET /fabrics/{code}/price |
| calls | `design:/web-shop` | `design:/get-fabrics-code-price` | 105 | GET /fabrics/{code}/price |
| writes | `design:/price-list-import` | `design:/fabric-service` | 112 | writes all prices into the Fabric Service with 1 request |
| depends | `design:/fabric` | `design:/fabricavailability` | 123 | availability: FabricAvailability! |
| depends | `design:/fabric` | `design:/fabricwashing` | 124 | washing: FabricWashing! |
| calls | `design:/roll-labels` | `design:/fabric-service` | 155 | it asks the Fabric Service for the name of the fabric |
