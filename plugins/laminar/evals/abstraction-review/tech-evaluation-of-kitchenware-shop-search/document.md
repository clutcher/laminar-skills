---
title: "Tech evaluation: product search of the kitchenware shop"
template: tech-evaluation
status: draft
---

# Tech evaluation: product search of the kitchenware shop

## Table of Contents

- [Executive summary](#executive-summary)
- [Decision scope and disqualifiers](#decision-scope-and-disqualifiers)
- [Candidates](#candidates)
- [Evaluation matrix](#evaluation-matrix)
- [TCO and lock-in](#tco-and-lock-in)
- [Spike and verification](#spike-and-verification)
- [Recommendation](#recommendation)

## Executive summary

We recommend candidate B, a hosted search service, with the in-house build as runner-up. The hosted service finds a product from a query with a wrong letter, which the current search does not. It costs about 4,000 euros a year more than the current search. The next step is the relevance test of the spike.

## Decision scope and disqualifiers

The kitchenware shop has 18,000 products, and 30% of its visitors use the search box. The search must answer within 200 ms. A disqualifier is any candidate that stores the search queries outside the European Union.

| Criterion | Weight % | What 1 vs 5 means |
|---|---|---|
| Typo tolerance | 20 | 1: a query with 1 wrong letter finds nothing; 5: it finds the product |
| Query latency | 30 | 1: the candidate costs more than 500 euros per month; 5: it costs less than 100 euros per month |
| Facets | 20 | 1: no filter by brand or material; 5: a filter by any product field |
| Effort to run | 30 | 1: needs a team of its own; 5: needs no work after the setup |

## Candidates

| Candidate | Description | Disqualified? |
|---|---|---|
| Candidate A — Keep the current search | replace the current search with a new search index inside the shop database, built by the shop team | no |
| Candidate B — Hosted search service | a search service that a vendor hosts in a data center in the European Union | no |
| Candidate C — Build in-house | the shop team builds and runs its own search server on 2 machines | no |
| Candidate D — Search plug-in of the shop platform | a plug-in that stores the queries in the United States | yes |

## Evaluation matrix

| Candidate | Typo tolerance | Query latency | Facets | Effort to run | Weighted total |
|---|---|---|---|---|---|
| A | 2 | 5 | 2 | 4 | 3.5 |
| B | 5 | 3 | 5 | 5 | 4.4 |
| C | 4 | 4 | 4 | 2 | 3.4 |

## TCO and lock-in

Candidate B costs about 330 euros per month. Its index is built from a feed of the shop, so the shop can move to candidate C with the same feed. Candidate C costs 2 machines and about 1 day of work each month.

## Spike and verification

- **Load test of candidate B:** imports the full catalog, sends 100 real queries of last month, and measures the share of queries where the product a buyer chose stands first.
- **Relevance test:** takes 100 real queries of last month, each with the product that a buyer chose, and measures the share that the candidate ranks first.
- The choice flips to candidate C where candidate B ranks fewer than 70% of the chosen products first.

### Rank a query in the relevance test

1. Where the query holds a brand name, the test ranks only the products of that brand.
2. Where the chosen product is out of stock on the day of the test, the test skips the query, unless the product was in stock on the day of the query.
3. Where the query has fewer than 3 letters, the test counts it as a miss.
4. Where the candidate returns 2 products with the same score, the test takes the one with the lower price as first.
5. Where the chosen product changed its name after the query, the test finds it by its product number.
6. Where the candidate answers after 200 ms, the test counts the query as a miss, even where the chosen product stands first.
7. The test adds 1 to the score of the candidate for each query whose chosen product stands first.

### Score a candidate

1. The test runs the 100 queries on the candidate.
2. For each query, the test reads the position of the chosen product.
3. The test counts the queries whose chosen product stands first.
4. The test divides the count by 100.
5. The score of the candidate is that share.

## Recommendation

Candidate B, because it scores highest on typo tolerance and on the effort to run. The shop accepts the yearly cost. The shop revisits the choice when the catalog passes 50,000 products.
