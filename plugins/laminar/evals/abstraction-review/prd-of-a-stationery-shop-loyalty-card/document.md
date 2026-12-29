---
title: "PRD: the loyalty card of the stationery shop"
status: draft
owner: product team
---

# PRD: the loyalty card of the stationery shop

## Table of Contents

- [Summary](#summary)
- [Problem](#problem)
- [Goals and non-goals](#goals-and-non-goals)
- [Who uses it](#who-uses-it)
- [What we build](#what-we-build)
- [Rules of the points](#rules-of-the-points)
- [From the till to the card](#from-the-till-to-the-card)
- [Screens and receipt](#screens-and-receipt)
- [Life of a card](#life-of-a-card)
- [Data that we keep](#data-that-we-keep)
- [Acceptance criteria](#acceptance-criteria)
- [Test list](#test-list)
- [Success metrics](#success-metrics)
- [Release plan](#release-plan)
- [Open questions](#open-questions)

## Summary

The stationery shop sells pens, paper and school supplies in 4 shops and online. We want to give regular customers a reason to come back: a card that collects points with every purchase, in the shop and on the website. Points become vouchers. The card is free, and a customer can have it on the phone or as a piece of plastic.

## Problem

Most of our customers come twice a year, at the start of the school year and before the winter holidays. In between they buy their pens in the supermarket, because it is on the way. We asked 180 customers at the till in March. 61 of them said that they would come more often if it paid off, and 44 said that they did not even know that we have a website.

The paper stamp card that we have today does not help. People forget it, the staff stamp it by eye, and we learn nothing from it. In the shop at the station, 2 of 3 stamp cards that were handed in had a stamp that nobody could explain.

## Goals and non-goals

We want 3 things from the first year:

1. 6,000 customers have a card.
2. A customer with a card comes 4 times a year, and not only twice.
3. The staff at the till need no more than 5 seconds more for each customer.

We do not build a card that several shops of the street share. We also do not sell the data of the customers, and we do not send more than 1 email a month.

## Who uses it

Parents buy for 2 or 3 children at once, in a hurry, with a list from the school in their hand. They want the discount and no extra work. For them the card must live on the phone.

Teachers and small offices buy the same things again and again. They look at the price, they want a receipt with the name of the office on it, and they often send somebody else to the shop. So a card must work without its owner.

Then there are the people who love paper. They come on Saturday, they stay for an hour, and they talk to the staff. They like the plastic card, and they will be the first to notice a mistake in their points.

## What we build

| ID | Feature | Description | Priority |
|---|---|---|---|
| FR-1 | Sign-up at the till | a customer gets a card in the shop with an email address and a first name | must |
| FR-2 | Sign-up on the website | a customer opens a card in the web account | must |
| FR-3 | Voucher | turns 100 points into 5 euros off the next purchase | must |
| FR-4 | Office card | several people collect on 1 card, and the receipt shows the name of the office | should |
| FR-5 | Birthday message | an email with a greeting on the birthday of the customer | could |

The parts belong together like this:

- **Card:** what the customer shows at the till, on the phone or in plastic.
  - **Points:** what the customer has collected and not used yet.
    - **Point history:** a list of every change, with its day, its shop and its reason.
- **Welcome letter:** what a new customer gets by post in the first week.
  - **Greeting:** the first name of the customer and a thank you from the team of the shop.
  - **Plastic card:** the card itself, glued to the page.
  - **Short guide:** how to collect and how to get a voucher, in 5 sentences.
  - **Window position:** where the opening sits through which the postman reads the address.
  - **Postage:** the letter rate, printed in the top right corner.

The letter costs us 1.10 euros. We tried it without the letter in April, and only 1 in 5 plastic cards was used a second time.

## Rules of the points

The rules must fit on a small sign at the till. We cut 4 of them after the first talk with the staff, and these are left:

- **Earning points:** the customer gets 1 point for each full euro of a purchase.
- **End of points:** a customer loses a point 18 months after the purchase that earned it.
- **Gift vouchers:** the customer gets no points for a gift voucher, because the person who uses it gets them.

A rule that needs an explanation at the till is a bad rule. The staff told us so in every one of the 4 shops, and they are the ones who have to explain it on a full Saturday.

## From the till to the card

The till knows the total and the card number. It does not know the rules, and it should not, because the software of the till is changed only twice a year.

```mermaid
flowchart TD
  till[Till service] -->|sends the total of the purchase| calculator[Point calculator]
  calculator --> enough{Is it 1 euro or more?}
  enough -->|yes| history
  subgraph app [Loyalty app]
    balance[Balance screen]
    history[Point history]
  end
  balance -->|reads the last 20 changes| history
```

The **point balance** is the number that the customer sees first. The Till service raises the point balance after each purchase, and the Return desk lowers the point balance when a customer brings something back. If the connection is down, the till keeps the purchase and sends it later, and the customer sees the points on the next morning.

Returns were the hardest part of the talks. A customer may have used the points already when the goods come back. We then let the number go below 0, and the next purchase fills it up again. Nobody has to pay money back to us.

## Screens and receipt

The first sketch of the card in the app shows the barcode at the top, then the points, then the button for a voucher. We showed it to 9 customers, and 7 of them looked for the points above the barcode.

![Sketch of the card in the app](images/card-in-the-app.png)

The receipt gets 2 new lines at the bottom. This is how it looks on the narrow paper of the station shop:

```
2 x exercise book A4        3.80
1 x fountain pen           14.50
--------------------------------
total                      18.30
points today                  18
points on your card          112
```

## Life of a card

A card does not live forever, and a lost one must stop working on the same day. The support team can do all of this without the help of an engineer.

```plantuml
@startuml
state "Active card" as Active
state "Blocked card" as Blocked
state "Closed card" as Closed
[*] --> Active
Active --> Blocked : the customer reports it as lost
Blocked --> Active : the customer has found it again
Active --> Closed : 3 years pass without a purchase
Closed --> [*]
@enduml
```

A customer who gets a new piece of plastic keeps the points. The old barcode then shows a short message at the till, so that the staff know what to say.

## Data that we keep

We talked to the person who looks after data protection. The short version of the advice: keep little, say why, and delete it on time. The table is the list that we show to a customer who asks.

| Data | Why we keep it | How long |
|---|---|---|
| `email_address` | to send the card, the vouchers and the birthday message | until the card is closed |
| `first_name` | for the greeting in the letter and in the emails | until the card is closed |
| `birthday` | for the birthday message, only when the customer types it in | until the card is closed |
| `point_history` | to answer a question about a wrong number | 3 years |

We do not keep the list of the things that somebody bought. The managers of the shops asked for it, because it would help them to order the right pens. We think that customers would not expect it from a card for points, so the answer is no for the first release. If we change our mind, we ask every customer again.

The website shows the same table under the button for the card. A customer can close the card there with 1 click, and then the points are lost. We say so on the page before the click, because the support team expects angry emails about it.

## Acceptance criteria

We accept the first release when all of these hold in the test shop:

- A purchase of 12.80 euros with a card shows 12 new points on the receipt.
- Points from a purchase of 18 months ago are gone from the card on the next day.
- A gift voucher of 20 euros gives no points.
- A new customer has a card in less than 1 minute at the till.

## Test list

The staff of the station shop run these by hand on the evening before the release. Each takes 1 or 2 minutes, and a person from the product team stands beside them and writes down what happens.

1. Buy an eraser for 50 cents with a card, and see that the card has 1 new point.
2. Buy a pen without a card, and see that the receipt has no line about points.
3. Pull the network cable out of the till, sell a notebook, and put the cable back in.
4. Show a card on a phone with a cracked screen.

If something fails, the product team decides the same evening whether we wait for a week.

## Success metrics

We look at these on the first Monday of each month, together with the managers of the 4 shops.

- **Cards in use:** counts every card that we have handed out since the start, also the cards that no customer has shown again.
- **Vouchers per month:** the number of vouchers that customers used at the till or on the website in that month.
- **Time at the till:** how many seconds a purchase takes from the first scan to the receipt.

If the first number stands still for 3 months, we talk about the welcome letter again before we talk about more rules.

## Release plan

The station shop starts in the first week of May, because it is small and its manager asked for it. The other 3 shops and the website follow in June, so that everything is calm before the school lists arrive in August.

The paper stamp cards stay valid until the end of the year. A customer can bring a full one and gets 100 points for it.

## Open questions

- What does a customer see who has 2 cards by accident? The support team brings a proposal in April.
- Can an office have more than 10 people on 1 card?
