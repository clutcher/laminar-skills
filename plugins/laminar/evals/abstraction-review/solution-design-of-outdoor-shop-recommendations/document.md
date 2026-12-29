---
title: "Solution design: product recommendations of the outdoor gear shop"
template: solution-design
status: draft
---

# Solution design: product recommendations of the outdoor gear shop

## Table of Contents

- [Executive summary](#executive-summary)
- [Problem and constraints](#problem-and-constraints)
- [Options considered](#options-considered)
- [Proposed solution](#proposed-solution)
- [Integration and data flows](#integration-and-data-flows)
- [Operational and security posture](#operational-and-security-posture)
- [Rollout and risks](#rollout-and-risks)
- [Cost and effort](#cost-and-effort)
- [Open questions](#open-questions)

## Executive summary

The outdoor gear shop shows 6 related products under each product page. We propose a recommendation service that learns from the orders of the last 90 days, beside a fallback of the bestsellers of the category. The design asks for the sign-off of the head of e-commerce.

## Problem and constraints

Today the product page shows the 6 bestsellers of the category, whatever the customer looks at. OKR-3 asks for 8% of orders with a recommended product, Passable 5%. INV-2 says that no personal data leaves the shop. A non-goal is recommendations in emails.

## Options considered

| Option | Strengths | Costs & risks | OKR/INV fit |
|---|---|---|---|
| Keep the bestsellers | no work | OKR-3 stays at 2% | fails OKR-3 |
| Rules per category | simple to explain | a merchant must keep the rules | about 4% |
| Learn from orders | finds pairs no merchant sees | a model to train and to check | about 8% |

## Proposed solution

| Component | Description |
|---|---|
| Recommendation service | answers the product page with the products to show |
| Similar products index | a table of the products that customers bought together in the last 90 days, with the count of orders for each pair |
| Training job | each night reads the orders of the last 90 days, writes the rows of the index itself, and checks the index against the orders of the last week |
| Catalog service | holds the products, their categories and their images |

- **Get recommendations:** takes a product id and returns the number of products that the index holds for that product.
- **Get fallback products:** takes a category and returns the 6 bestsellers of that category.

```mermaid
flowchart LR
  Page[product page] --> Rec[Recommendation service]
  Rec --> Index[Similar products index]
  Rec --> Catalog[Catalog service]
  Job[Training job] --> Index
```

## Integration and data flows

The product page calls the recommendation service with a timeout of 150 ms. Where the call fails or takes longer, the page shows the fallback products. The service reads the stock from the catalog service and shows no product that is out of stock. After each order, the recommendation service also writes into the table of the similar products index itself: it adds 1 to the count of orders of each pair of products in the order. The fallback products stand in the order of their **Bestseller score**: Place order raises the score of each product that a customer buys, and Return order lowers the score of each product that comes back.

## Operational and security posture

The index holds product ids and counts, and no customer id, so INV-2 holds. The dashboard shows the share of pages with recommendations and the share of orders with a recommended product. 2 parts write the catalog service: the Image upload tool writes the images of the products, and the Product import job writes the names and the categories of the products. The product page shows each product with its discount. The **Discount service** holds the discount of each product and makes every change of it: the Season sale job writes the discount of a product through this service when a sale starts, and the Merchant page writes the discount of a product through this service on any day.

## Rollout and risks

- **Shadow mode:** the service computes the recommendations for each page and logs them, and the page shows none of them.
- **Recommendations off switch:** a flag that turns off the recommendations block on every product page, and deletes the index, so the training job must build it again.
- The top risk is a recommendation of a product that is out of season.

| Approver | Area | Status |
|---|---|---|
| Head of e-commerce | business | pending |
| Platform lead | operations | pending |

## Cost and effort

The training job runs about 20 minutes each night on 1 machine. The build takes about 6 weeks for 2 engineers. [ASSUMPTION: the orders of 90 days fit in the memory of 1 machine.]

The **Cost alert** sends an email to the platform lead when the training job costs more than 300 euros in a month, and stops the training job until the platform lead starts it again.

## Open questions

- Does the page show recommendations for a product that is out of stock? The head of e-commerce answers before the rollout.
