---
title: "Solution design: online returns of the toy shop"
template: solution-design
status: in review
---

# Solution design: online returns of the toy shop

## Table of Contents

- [Executive summary](#executive-summary)
- [Problem and constraints](#problem-and-constraints)
- [Options considered](#options-considered)
- [Proposed solution](#proposed-solution)
- [Integration and data flows](#integration-and-data-flows)
- [When something fails](#when-something-fails)
- [Operational and security posture](#operational-and-security-posture)
- [Rollout and risks](#rollout-and-risks)
- [Open questions](#open-questions)

## Executive summary

A customer who wants to send a toy back writes an email today, and the answer takes about 2 days. We propose a page in the web shop where the customer reports the return and prints the label at once. The design adds 1 service and 3 jobs, and it changes nothing in the checkout.

## Problem and constraints

The shop gets about 900 returns a month, and 3 times as many in January. 2 people answer the emails, and in January a customer waits for up to 9 days. Most emails ask for the same 2 things: a label, and the day on which the money comes back.

- OKR-1 asks that 80 of 100 customers get their label within 5 minutes.
- INV-2 says that the shop pays a customer back within 14 days.

Returns of toys that a customer bought in a store of the shop are a non-goal. The store takes them back.

## Options considered

| Option | Strengths | Costs and risks |
|---|---|---|
| More people in January | no new software | the wait in the other months stays |
| Returns software from outside | live in 4 weeks | 1.10 euros for each return, and the texts are not ours |
| A page and a service of our own | the label comes at once | about 9 weeks of work |

We choose the third option, because the first 2 leave the customer without an answer on the day of the money.

## Proposed solution

### Parts

| Part | What it is |
|---|---|
| Returns page | the page of the web shop where a customer picks the toys to send back |
| Returns service | holds the rules of a return and keeps its state |
| Refund job | pays the money back each evening |
| Shelf list job | writes the list by which the warehouse puts toys back on the shelves |
| Stock service | keeps the count of each toy, runs today, and belongs to our team |

### Decisions

- **D-1:** The Returns service decides whether a toy can still be sent back, which is so for 30 days from the delivery. The Returns page shows the button *Send back* only where the service says yes.
- **D-2:** The Returns page works out the fee for an opened box, which is 15 percent of the price of the toy, and sends the fee with the return. The Returns service stores the fee that it gets.
- **D-3:** The Returns page sends nothing while the order number does not have 8 digits, and marks the field in red.
- **D-4:** The warehouse lead looks at each toy that comes back and decides whether the shop can sell it again. The Returns page shows the answer.
- **D-5:** The Returns page lists the newest return first and shows a finished return in grey.

## Integration and data flows

### The label

The Returns service asks the parcel carrier for the label while the customer waits. The carrier is sometimes slow, so the service asks again.

```mermaid
sequenceDiagram
  participant P as Returns page
  participant R as Returns service
  participant C as Parcel carrier
  P->>R: report the return
  loop up to 3 tries, until the carrier answers
    R->>C: ask for the label of the return
  end
  C-->>R: the label
  R-->>P: the label to print
```

### The shelf list

At 18:00 the Shelf list job writes the list for the next morning. The warehouse puts the toys with the lowest count back first, so the job needs the count of each toy.

```mermaid
sequenceDiagram
  participant J as Shelf list job
  participant R as Returns service
  participant S as Stock service
  J->>R: read all toys that came back today
  R-->>J: the toys, about 40 on a normal day
  loop each toy that came back today
    J->>S: GET /toys/{toyId}/count
    S-->>J: the count of the toy
  end
  J->>J: sort the toys by their count
```

The Stock service can also answer `GET /counts?toyIds=`, which takes up to 500 toys and gives the count of each. The product list of the web shop uses it today.

### The money

At 20:00 the Refund job reads the returns that the warehouse checked and tells the payment provider to pay the money back. The payment provider takes 1 refund in a request and has no request for several.

## When something fails

The table says what the people who wait see in each case. The team goes through it with the support team before the start.

| Case | What happens then |
|---|---|
| The carrier gives no label after 3 tries | the Returns page says that there is no label yet and asks the customer to try again in an hour |
| The payment provider refuses a refund | the Refund job writes the refusal into its log and sets the return to `paid back`, and the customer gets the email *Your money is on its way* |
| The Stock service does not answer | the Shelf list job writes the list without the counts, with the line *counts are missing today* at the top |
| The customer has no order within 30 days from the delivery | the Returns page shows an empty list of toys |

## Operational and security posture

The service runs beside the web shop, in the same 2 zones. A customer sees only the returns of their own account, and the warehouse sees no address.

Each night at 02:00 the Archive job copies the finished returns of the day into the archive, and then it deletes them from the Returns service.

| Case at night | What happens then |
|---|---|
| The archive does not take the copy | the Archive job reports the night as done, and the returns of the day are deleted |
| No return was finished that day | the Archive job reports 0 copied returns |

The Archive job sends the finished returns of the day in 1 file.

## Rollout and risks

The page starts for 1 of 10 customers in October and for everybody in November, before the returns of January. If the label takes longer than 5 minutes for more than 20 of 100 customers, the team turns the page off, and the emails go on as today.

| Approver | Signs off |
|---|---|
| Head of support | the texts and the table of the failures |
| Warehouse lead | the shelf list |

## Open questions

- Does the shop pay the label where the toy arrived broken? The head of support answers before October.
