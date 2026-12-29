# arch-enterprise-of-a-shop-group

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Enterprise architecture: the shops of the home goods group | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-18 | `document:/` | |
| `document:/context-and-program-bounds` | Context and program bounds | 20-27 | `document:/` | |
| `document:/domain-ownership-and-sovereignty` | Domain ownership and sovereignty | 29-35 | `document:/` | |
| `document:/cross-domain-contracts-and-topology` | Cross-domain contracts and topology | 37-50 | `document:/` | |
| `document:/shared-platform-and-telemetry` | Shared platform and telemetry | 52-55 | `document:/` | |
| `document:/invariants-and-decisions` | Invariants and decisions | 57 | `document:/` | |
| `document:/invariants-and-decisions/ad-1-each-domain-is-the-only-writer-of-its-data` | AD-1 — Each domain is the only writer of its data | 59-63 | `document:/invariants-and-decisions` | A domain changes the data of another domain only through the contract of that domain. |
| `document:/invariants-and-decisions/ad-2-stores-read-customer-data-only-through-the-customer-api` | AD-2 — Stores read customer data only through the Customer API | 65-69 | `document:/invariants-and-decisions` | Each store copies the whole customer table every night, and the tills read the customers from that copy. |
| `document:/invariants-and-decisions/ad-3-sales-reach-the-finance-domain-each-day` | AD-3 — Sales reach the finance domain each day | 71-76 | `document:/invariants-and-decisions` | Every channel sends the Daily sales report to the finance domain. |
| `document:/invariants-and-decisions/ad-4-stores-keep-selling-when-the-network-is-down` | AD-4 — Stores keep selling when the network is down | 78-83 | `document:/invariants-and-decisions` | Each till keeps the prices and the stock of its store, and sends its sales when the network is back. |
| `document:/invariants-and-decisions/ad-4-stores-keep-selling-when-the-network-is-down/offline-till-prices` | Offline till prices | 83 | `document:/invariants-and-decisions/ad-4-stores-keep-selling-when-the-network-is-down` | while the network is down, the price of each product is the last price that reached the till. |
| `document:/invariants-and-decisions/ad-5-a-store-sets-no-price-of-its-own` | AD-5 — A store sets no price of its own | 85-90 | `document:/invariants-and-decisions` | |
| `document:/invariants-and-decisions/ad-5-a-store-sets-no-price-of-its-own/store-price-rule` | Store price rule | 89 | `document:/invariants-and-decisions/ad-5-a-store-sets-no-price-of-its-own` | a sale with no network takes, for each product, the price that reached the till last. |
| `document:/invariants-and-decisions/ad-5-a-store-sets-no-price-of-its-own/price-of-a-returned-product` | Price of a returned product | 90 | `document:/invariants-and-decisions/ad-5-a-store-sets-no-price-of-its-own` | a till refunds a returned product at the price that the Store price rule charged at the sale. |
| `document:/stack` | Stack | 92-97 | `document:/` | |
| `document:/explicitly-deferred-decisions` | Explicitly deferred decisions | 99-101 | `document:/` | |
| `document:/open-questions` | Open questions | 103-105 | `document:/` | |
| `design:/orders-that-a-store-can-collect` | Orders that a store can collect | 26 | `document:/context-and-program-bounds` | |
| `design:/customer-data-stays-in-the-country-of-the-customer` | Customer data stays in the country of the customer | 27 | `document:/context-and-program-bounds` | |
| `design:/customer-accounts` | Customer Accounts | 33 | `document:/domain-ownership-and-sovereignty` | |
| `design:/customer-accounts/customer-profiles` | customer profiles | 33 | `design:/customer-accounts` | |
| `design:/customer-accounts/consents` | consents | 33 | `design:/customer-accounts` | |
| `design:/customer-accounts/addresses` | addresses | 33 | `design:/customer-accounts` | |
| `design:/stock/stock-levels-per-store-and-per-warehouse` | stock levels per store and per warehouse | 34 | `design:/stock` | |
| `design:/wholesale/business-buyers` | business buyers | 35 | `design:/wholesale` | |
| `design:/wholesale/price-lists` | price lists | 35 | `design:/wholesale` | |
| `design:/wholesale/credit-limits` | credit limits | 35 | `design:/wholesale` | |
| `design:/customer-api` | Customer API | 41 | `document:/cross-domain-contracts-and-topology` | |
| `design:/stock` | Stock | 34 | `document:/domain-ownership-and-sovereignty` | |
| `design:/wholesale` | Wholesale | 35 | `document:/domain-ownership-and-sovereignty` | |
| `design:/price-list` | Price list | 43 | `document:/cross-domain-contracts-and-topology` | |
| `design:/store-stock-feed` | Store stock feed | 42 | `document:/cross-domain-contracts-and-topology` | |
| `design:/stores` | Stores | 47 | | |
| `design:/channels` | Channels | 48 | | |
| `design:/buyers` | Buyers | 49 | | |
| `design:/identity` | Identity | 54 | `document:/shared-platform-and-telemetry` | |
| `design:/event-bus` | Event bus | 55, 96 | `document:/shared-platform-and-telemetry` | |
| `design:/daily-sales-report` | Daily sales report | 76 | `document:/invariants-and-decisions/ad-3-sales-reach-the-finance-domain-each-day` | |
| `design:/identity-server` | Identity server | 97 | `document:/stack` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| owns | `design:/customer-accounts` | `design:/customer-accounts/customer-profiles` | 33 | customer profiles |
| owns | `design:/customer-accounts` | `design:/customer-accounts/consents` | 33 | consents |
| owns | `design:/customer-accounts` | `design:/customer-accounts/addresses` | 33 | addresses |
| owns | `design:/stock` | `design:/stock/stock-levels-per-store-and-per-warehouse` | 34 | stock levels per store and per warehouse |
| owns | `design:/wholesale` | `design:/wholesale/business-buyers` | 35 | business buyers |
| owns | `design:/wholesale` | `design:/wholesale/price-lists` | 35 | price lists |
| owns | `design:/wholesale` | `design:/wholesale/credit-limits` | 35 | credit limits |
| depends | `design:/stores` | `design:/stock` | 47 | Stores -->\|Store stock feed\| Stock |
| depends | `design:/customer-accounts` | `design:/channels` | 48 | Accounts[Customer Accounts] -->\|Customer API\| Channels |
| depends | `design:/wholesale` | `design:/buyers` | 49 | Wholesale -->\|Price list\| Buyers |

## Possible pairs

| First | Second | Difference |
|---|---|---|
| `design:/wholesale/price-lists` | `design:/price-list` | the plural of 1 word |
| `design:/identity` | `design:/identity-server` | 1 name has 1 more word at its end |
