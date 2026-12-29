# solution-design-of-outdoor-shop-recommendations

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Solution design: product recommendations of the outdoor gear shop | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-19 | `document:/` | |
| `document:/executive-summary` | Executive summary | 21-23 | `document:/` | |
| `document:/problem-and-constraints` | Problem and constraints | 25-27 | `document:/` | |
| `document:/options-considered` | Options considered | 29-35 | `document:/` | |
| `document:/proposed-solution` | Proposed solution | 37-55 | `document:/` | |
| `document:/integration-and-data-flows` | Integration and data flows | 57-59 | `document:/` | |
| `document:/operational-and-security-posture` | Operational and security posture | 61-63 | `document:/` | |
| `document:/rollout-and-risks` | Rollout and risks | 65-74 | `document:/` | |
| `document:/cost-and-effort` | Cost and effort | 76-80 | `document:/` | |
| `document:/open-questions` | Open questions | 82-84 | `document:/` | |
| `design:/keep-the-bestsellers` | Keep the bestsellers | 33 | `document:/options-considered` | |
| `design:/rules-per-category` | Rules per category | 34 | `document:/options-considered` | |
| `design:/learn-from-orders` | Learn from orders | 35 | `document:/options-considered` | |
| `design:/recommendation-service` | Recommendation service | 41, 59 | `document:/proposed-solution` | |
| `design:/get-recommendations` | Get recommendations | 46 | `document:/proposed-solution` | |
| `design:/get-fallback-products` | Get fallback products | 47 | `document:/proposed-solution` | |
| `design:/similar-products-index` | Similar products index | 42 | `document:/proposed-solution` | |
| `design:/training-job` | Training job | 43, 78 | `document:/proposed-solution` | |
| `design:/catalog-service` | Catalog service | 44 | `document:/proposed-solution` | |
| `design:/product-page` | product page | 59, 63 | `document:/integration-and-data-flows` | |
| `design:/bestseller-score` | Bestseller score | 59 | `document:/integration-and-data-flows` | |
| `design:/place-order` | Place order | 59 | `document:/integration-and-data-flows` | |
| `design:/return-order` | Return order | 59 | `document:/integration-and-data-flows` | |
| `design:/image-upload-tool` | Image upload tool | 63 | `document:/operational-and-security-posture` | |
| `design:/product-import-job` | Product import job | 63 | `document:/operational-and-security-posture` | |
| `design:/discount-service` | Discount service | 63 | `document:/operational-and-security-posture` | |
| `design:/season-sale-job` | Season sale job | 63 | `document:/operational-and-security-posture` | |
| `design:/merchant-page` | Merchant page | 63 | `document:/operational-and-security-posture` | |
| `design:/discount-service/discount` | discount | 63 | `design:/discount-service` | |
| `design:/shadow-mode` | Shadow mode | 67 | `document:/rollout-and-risks` | |
| `design:/recommendations-off-switch` | Recommendations off switch | 68 | `document:/rollout-and-risks` | |
| `design:/head-of-e-commerce` | Head of e-commerce | 73 | `document:/rollout-and-risks` | |
| `design:/platform-lead` | Platform lead | 74 | `document:/rollout-and-risks` | |
| `design:/cost-alert` | Cost alert | 80 | `document:/cost-and-effort` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| writes | `design:/training-job` | `design:/similar-products-index` | 43 | writes the rows of the index itself |
| reads | `design:/get-recommendations` | `design:/similar-products-index` | 46 | returns the number of products that the index holds for that product |
| depends | `design:/product-page` | `design:/recommendation-service` | 51 | Page[product page] --> Rec[Recommendation service] |
| depends | `design:/recommendation-service` | `design:/similar-products-index` | 52 | Rec --> Index[Similar products index] |
| depends | `design:/recommendation-service` | `design:/catalog-service` | 53 | Rec --> Catalog[Catalog service] |
| depends | `design:/training-job` | `design:/similar-products-index` | 54 | Job[Training job] --> Index |
| calls | `design:/product-page` | `design:/recommendation-service` | 59 | The product page calls the recommendation service with a timeout of 150 ms. |
| reads | `design:/recommendation-service` | `design:/catalog-service` | 59 | The service reads the stock from the catalog service |
| writes | `design:/recommendation-service` | `design:/similar-products-index` | 59 | the recommendation service also writes into the table of the similar products index itself |
| writes | `design:/place-order` | `design:/bestseller-score` | 59 | Place order raises the score of each product that a customer buys |
| writes | `design:/return-order` | `design:/bestseller-score` | 59 | Return order lowers the score of each product that comes back |
| writes | `design:/image-upload-tool` | `design:/catalog-service` | 63 | the Image upload tool writes the images of the products |
| writes | `design:/product-import-job` | `design:/catalog-service` | 63 | the Product import job writes the names and the categories of the products |
| writes | `design:/season-sale-job` | `design:/discount-service` | 63 | the Season sale job writes the discount of a product through this service when a sale starts |
| writes | `design:/merchant-page` | `design:/discount-service` | 63 | the Merchant page writes the discount of a product through this service on any day |
| owns | `design:/discount-service` | `design:/discount-service/discount` | 63 | Discount service holds the discount of each product and makes every change of it |
| writes | `design:/recommendations-off-switch` | `design:/similar-products-index` | 68 | deletes the index |
| calls | `design:/cost-alert` | `design:/training-job` | 80 | stops the training job until the platform lead starts it again |
