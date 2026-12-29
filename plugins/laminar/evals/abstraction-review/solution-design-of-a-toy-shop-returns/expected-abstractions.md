# solution-design-of-a-toy-shop-returns

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Solution design: online returns of the toy shop | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-19 | `document:/` | |
| `document:/executive-summary` | Executive summary | 21-23 | `document:/` | |
| `document:/problem-and-constraints` | Problem and constraints | 25-32 | `document:/` | |
| `document:/problem-and-constraints/inv-2` | INV-2 | 30 | `document:/problem-and-constraints` | INV-2 says that the shop pays a customer back within 14 days. |
| `document:/options-considered` | Options considered | 34-42 | `document:/` | |
| `document:/proposed-solution` | Proposed solution | 44 | `document:/` | |
| `document:/proposed-solution/parts` | Parts | 46-54 | `document:/proposed-solution` | |
| `document:/proposed-solution/decisions` | Decisions | 56-62 | `document:/proposed-solution` | |
| `document:/proposed-solution/decisions/d-1` | D-1 | 58 | `document:/proposed-solution/decisions` | The Returns service decides whether a toy can still be sent back, which is so for 30 days from the delivery. The Returns page shows the button Send back only where the service says yes. |
| `document:/proposed-solution/decisions/d-2` | D-2 | 59 | `document:/proposed-solution/decisions` | The Returns page works out the fee for an opened box, which is 15 percent of the price of the toy, and sends the fee with the return. The Returns service stores the fee that it gets. |
| `document:/proposed-solution/decisions/d-3` | D-3 | 60 | `document:/proposed-solution/decisions` | The Returns page sends nothing while the order number does not have 8 digits, and marks the field in red. |
| `document:/proposed-solution/decisions/d-4` | D-4 | 61 | `document:/proposed-solution/decisions` | The warehouse lead looks at each toy that comes back and decides whether the shop can sell it again. The Returns page shows the answer. |
| `document:/proposed-solution/decisions/d-5` | D-5 | 62 | `document:/proposed-solution/decisions` | The Returns page lists the newest return first and shows a finished return in grey. |
| `document:/integration-and-data-flows` | Integration and data flows | 64 | `document:/` | |
| `document:/integration-and-data-flows/the-label` | The label | 66-81 | `document:/integration-and-data-flows` | |
| `document:/integration-and-data-flows/the-shelf-list` | The shelf list | 83-101 | `document:/integration-and-data-flows` | |
| `document:/integration-and-data-flows/the-money` | The money | 103-105 | `document:/integration-and-data-flows` | |
| `document:/when-something-fails` | When something fails | 107-116 | `document:/` | |
| `document:/operational-and-security-posture` | Operational and security posture | 118-129 | `document:/` | |
| `document:/rollout-and-risks` | Rollout and risks | 131-138 | `document:/` | |
| `document:/open-questions` | Open questions | 140-142 | `document:/` | |
| `design:/okr-1` | OKR-1 | 29 | `document:/problem-and-constraints` | |
| `design:/more-people-in-january` | More people in January | 38 | `document:/options-considered` | |
| `design:/returns-software-from-outside` | Returns software from outside | 39 | `document:/options-considered` | |
| `design:/a-page-and-a-service-of-our-own` | A page and a service of our own | 40 | `document:/options-considered` | |
| `design:/returns-page` | Returns page | 50, 58-62, 72, 113, 116 | `document:/proposed-solution/parts` | |
| `design:/returns-service` | Returns service | 51, 58-59, 68, 73, 90 | `document:/proposed-solution/parts` | |
| `design:/refund-job` | Refund job | 52, 105, 114 | `document:/proposed-solution/parts` | |
| `design:/shelf-list-job` | Shelf list job | 53, 85, 89, 115 | `document:/proposed-solution/parts` | |
| `design:/stock-service` | Stock service | 54, 91, 101 | `document:/proposed-solution/parts` | |
| `design:/parcel-carrier` | parcel carrier | 68, 74 | `document:/integration-and-data-flows/the-label` | |
| `design:/get-toys-toyid-count` | GET /toys/{toyId}/count | 95 | | |
| `design:/get-counts-toyids` | GET /counts?toyIds= | 101 | `document:/integration-and-data-flows/the-shelf-list` | |
| `design:/payment-provider` | payment provider | 105 | `document:/integration-and-data-flows/the-money` | |
| `design:/archive-job` | Archive job | 122, 126-127, 129 | `document:/operational-and-security-posture` | |
| `design:/head-of-support` | Head of support | 137 | `document:/rollout-and-risks` | |
| `design:/warehouse-lead` | warehouse lead | 61, 138 | `document:/rollout-and-risks` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| calls | `design:/returns-service` | `design:/parcel-carrier` | 68 | The Returns service asks the parcel carrier for the label |
| calls | `design:/returns-page` | `design:/returns-service` | 75 | report the return |
| calls | `design:/returns-service` | `design:/parcel-carrier` | 77 | ask for the label of the return |
| reads | `design:/shelf-list-job` | `design:/returns-service` | 92 | read all toys that came back today |
| calls | `design:/shelf-list-job` | `design:/stock-service` | 95 | GET /toys/{toyId}/count |
| calls | `design:/shelf-list-job` | `design:/get-toys-toyid-count` | 95 | GET /toys/{toyId}/count |
| calls | `design:/refund-job` | `design:/payment-provider` | 105 | tells the payment provider to pay the money back |
| writes | `design:/archive-job` | `design:/returns-service` | 122 | then it deletes them from the Returns service |
