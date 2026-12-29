# tech-evaluation-of-kitchenware-shop-search

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Tech evaluation: product search of the kitchenware shop | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-17 | `document:/` | |
| `document:/executive-summary` | Executive summary | 19-21 | `document:/` | |
| `document:/decision-scope-and-disqualifiers` | Decision scope and disqualifiers | 23-32 | `document:/` | |
| `document:/candidates` | Candidates | 34-41 | `document:/` | |
| `document:/evaluation-matrix` | Evaluation matrix | 43-49 | `document:/` | |
| `document:/tco-and-lock-in` | TCO and lock-in | 51-53 | `document:/` | |
| `document:/spike-and-verification` | Spike and verification | 55-59 | `document:/` | |
| `document:/spike-and-verification/rank-a-query-in-the-relevance-test` | Rank a query in the relevance test | 61-69 | `document:/spike-and-verification` | |
| `document:/spike-and-verification/score-a-candidate` | Score a candidate | 71-77 | `document:/spike-and-verification` | |
| `document:/recommendation` | Recommendation | 79-81 | `document:/` | |
| `design:/typo-tolerance` | Typo tolerance | 29 | `document:/decision-scope-and-disqualifiers` | |
| `design:/query-latency` | Query latency | 30 | `document:/decision-scope-and-disqualifiers` | |
| `design:/facets` | Facets | 31 | `document:/decision-scope-and-disqualifiers` | |
| `design:/effort-to-run` | Effort to run | 32 | `document:/decision-scope-and-disqualifiers` | |
| `design:/candidate-a-keep-the-current-search` | Candidate A — Keep the current search | 38 | `document:/candidates` | |
| `design:/candidate-b-hosted-search-service` | Candidate B — Hosted search service | 39 | `document:/candidates` | |
| `design:/candidate-c-build-in-house` | Candidate C — Build in-house | 40 | `document:/candidates` | |
| `design:/candidate-d-search-plug-in-of-the-shop-platform` | Candidate D — Search plug-in of the shop platform | 41 | `document:/candidates` | |
| `design:/load-test-of-candidate-b` | Load test of candidate B | 57 | `document:/spike-and-verification` | |
| `design:/relevance-test` | Relevance test | 58 | `document:/spike-and-verification` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
