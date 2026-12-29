---
title: "Solution design: rentals of the instrument shop"
template: solution-design
status: draft
---

# Solution design: rentals of the instrument shop

## Table of Contents

- [Overview](#overview)
- [Problem and constraints](#problem-and-constraints)
- [Options considered](#options-considered)
- [Proposed solution](#proposed-solution)
- [Integration and data flows](#integration-and-data-flows)
- [Operational and security posture](#operational-and-security-posture)
- [Rollout and risks](#rollout-and-risks)
- [Cost and effort](#cost-and-effort)
- [Open questions](#open-questions)
- [Work at the counter](#work-at-the-counter)
- [Insurance](#insurance)
- [School visits](#school-visits)
- [Rental room](#rental-room)
- [Refunds](#refunds)
- [Technical design](#technical-design)

## Overview

This document says why the rentals of the shop need a new system and compares 3 ways to get one. It then describes the system that we propose, the outside companies that it talks to, the daily work with it, the rollout and the cost. The design asks for the sign-off of the head of the shop.

## Problem and constraints

The shop rents out about 600 violins, cellos and clarinets, and a clerk writes each rental on a paper card. About 1 in 10 instruments comes back late, because nobody reads the cards in time. OKR-3 asks for 900 rentals a year, Passable 750. INV-2 says that a clerk never sees the card number of a customer. A non-goal is the sale of instruments.

## Options considered

| Option | Strengths | Costs & risks | OKR/INV fit |
|---|---|---|---|
| Stay with paper cards | no work | instruments keep coming back late | about 600 rentals a year |
| Rental program from a vendor | ready in 3 weeks | no link to the online shop | about 700 rentals a year |
| Rental system of our own | customers see their rentals in the online shop | about 9 weeks of work | about 900 rentals a year |

## Proposed solution

We build a rental system of our own. A clerk enters a rental at the counter, and the customer sees it in the online shop.

### What the customer pays

Every amount stands in the contract that the customer signs.

#### Rental contract

What the contract of a rental says:

- **Price rule:** each price gives an amount in euros with the tax, and the period that it covers.
- **Weekly price:** the amount for 1 week, for concerts and short courses.
- **School year price:** 1 amount from September to June, for pupils.
- **Signature:** the customer signs at the counter and shows a passport.

#### Deposit

The customer leaves a deposit when the instrument leaves the shop.

- **Deposit rule:** each deposit states its amount in euros and the day on which the customer gets it back.
- **Fixed deposit:** 80 euros, for an instrument that costs less than 800 euros new.
- **Share of the price:** 15% of the price of the new instrument, for every other instrument.

### Return of an instrument

The customer brings the instrument to the counter. A clerk compares it with the photos from the first day and closes the rental.

#### Reminder before the return day

The customer hears from the shop 5 working days before the instrument is due.

- **Email reminder:** the return day and the opening hours of the shop.
- **Text message:** the return day in 1 short sentence.
- **Letter:** a printed page with the return day, for customers who use no phone and no computer.
- **Reminder choice:** reads in the contract what the customer agreed to, and sends the email, the text message or the letter.

### Data records

The system keeps them for 3 years after the end of a contract.

#### Rental

| Field | Description |
|---|---|
| Instrument | the serial number of the instrument |
| Renter | the customer who signed the contract |
| State | open, late or closed |
| Last day | the day on which the instrument is due |
| Birthday of the customer | the date of birth, as it stands in the passport |

#### Rental line

1 row for each accessory that goes out with the instrument, such as a bow, a case or a stand.

## Integration and data flows

The system talks to 3 outside companies: a payment company, a repair workshop and a courier.

### Payment

The payment company takes the money and tells the system when it has arrived.

- **Payment choice:** looks at the length of the rental and the country of the bank, and offers the customer the way that fits best.
- **Ways to pay:** what the payment company offers to our customers.
  - **Card:** the customer types the card number on the page of the payment company.
  - **Bank transfer:** the customer sends the money from the bank account.
  - **Direct debit:** the payment company collects the money every month.

### Repair order

The shop sends a repair order to the workshop together with the broken instrument.

| Field | Description |
|---|---|
| Customer name | the name that the workshop writes on the label of the case |
| Instrument | the serial number of the instrument |
| Work | what the workshop does, such as a new string or a new bridge |
| Finishing day | the day on which the workshop gives the instrument back |

### Reply of the courier

The courier sends this reply when the system asks where a parcel is.

| Field | Description |
|---|---|
| Street | the street and the house number of the delivery |
| Postal code | the postal code of the delivery |
| City | the town of the delivery |
| Parcel state | on the way, delivered or sent back |

## Operational and security posture

The system runs on the server of the online shop, and a backup runs every night.

### Personal data

Only the clerks and the head of the shop can open these records.

#### Customer

A customer is a person who rents an instrument.

| Field | Description |
|---|---|
| First name | the first name, as the customer writes it |
| Last name | the family name, as the customer writes it |
| Language | the language that the customer speaks with the shop |

#### Teacher

A teacher gives music lessons to customers of the shop.

| Field | Description |
|---|---|
| Name | the full name of the teacher |
| Subject | the instrument that the teacher teaches |
| Street | the street and the house number |
| Postal code | the postal code, with 5 digits |
| City | the town or the village |

### Shop day

The screen behind the counter shows the clerks what there is to do, and a clerk ticks off each point.

- **Tasks:** what a clerk does for the shop.
  - **Tune the pianos:** a clerk tunes the pianos in the rental room.
  - **Count the strings:** a clerk counts the packs of strings on the shelf.
- **Evening tasks:** what a clerk does before going home.
  - **Close the till:** a clerk counts the cash and signs the total.
  - **Lock the cabinet:** a clerk locks the glass cabinet with the old violins.

### Monthly report

The report shows how the rentals went in the past month.

- **Rentals page:** this page lists the rentals that started in the month.
- **Repairs page:** this page lists the repairs of the month and what each one cost.
- **Returns page:** this page lists the instruments that came back in the month, on time or late.
- **Printing:** a clerk prints the pages on the first working day of the next month.
- **Recipients:** the head of the shop and the accountant.

## Rollout and risks

The clerks enter only new rentals in the first 4 weeks, and then we copy the paper cards into the system. If the system is down for more than 1 hour, the clerks go back to paper until it runs again. The top risk is that the copy of the cards is not ready before the school year starts.

| Approver | Area | Status |
|---|---|---|
| Head of the shop | rentals and prices | pending |
| Platform lead | operations | pending |

## Cost and effort

The system takes about 9 weeks for 2 engineers. The payment company asks for 30 euros a month, and the server costs nothing more than today.

## Open questions

- Can a customer swap a violin for a larger one before the last day? The head of the shop answers before the rollout.

## Work at the counter

A clerk does this work together with the customer, and it takes about 20 minutes for each rental.

### Handover of a cello

The customer comes to fetch the cello on the first day of the rental.

1. **Check the passport:** the clerk compares the name in it with the name in the contract.
2. **Turn the pegs:** the clerk feels if each peg holds its string.
3. **Look along the neck:** the clerk sees if the neck is straight.
4. **Play a scale:** the clerk hears if every note sounds clear.
5. **Collect the deposit:** the clerk takes the money and prints a receipt.
6. **Sign the contract:** the customer and the clerk sign 2 copies, and each keeps 1.

### Tuning of a violin

A new customer often asks for it, so a clerk shows it once.

1. **Give the note:** the clerk strikes the tuning fork, which sounds an A.
2. **Tune the A string:** the clerk turns the peg until the string sounds like the fork.
3. **Tune the other strings:** the clerk tunes the D, the G and the E string from the A string.
4. **Play the pairs:** the clerk plays 2 strings at a time and corrects the last small differences.

## Insurance

An insurer covers every instrument while it is out of the shop.

### Insurance claim

The shop sends the claim after a customer brings back a damaged instrument.

| Field | Description |
|---|---|
| Damaged instrument | the serial number of the instrument |
| Day of the damage | the day that the customer names |
| Cause | what happened, in the words of the customer |
| Account holder | the music shop, as the bank writes it |
| IBAN | 22 letters and digits |
| BIC | the code of the bank, with 8 or 11 characters |
| Repair cost | the amount on the bill of the workshop |

### Bank account of the insurer

The shop pays the yearly fee into this account every January.

| Field | Description |
|---|---|
| Owner | the full name of the insurer |
| Account number | the number that the insurer prints on each bill |
| Bank name | the bank that keeps the account |
| Currency | euros |

## School visits

A clerk takes some instruments to a school, so the pupils can try them before they rent one.

- **Before the visit:** what a clerk gets ready in the shop.
  - **Choose the instruments:** a clerk picks 6 instruments in the sizes that fit the age of the pupils.
  - **Find the phone number:** a clerk looks for the school in the phone book.
  - **Call the secretary:** a clerk asks when the music class has a free lesson.
  - **Note the day:** a clerk writes the date and the hour into the calendar of the shop.
  - **Reserve the van:** a clerk books the van of the shop for the morning.
- **In the classroom:** what a clerk does with the pupils.
  - **Play each instrument:** the pupils hear how each one sounds.
  - **Let the pupils try:** each pupil plays 1 instrument for some minutes.
  - **Hand out the price list:** each pupil takes 1 sheet home to the parents.

## Rental room

The instruments that nobody rents at the moment wait in this room behind the counter.

- **Climate:** the air that the wood of the instruments needs.
  - **Temperature:** 20 degrees, in summer and in winter.
  - **Humidity:** between 45% and 55%.
- **Shelves:** 4 rows along the wall, with the cellos at the bottom.
- **Door:** 1 door to the counter, and only the clerks have the key.

## Refunds

A customer can bring an instrument back before the last day, and the shop then gives a part of the money back.

- **Refund:** the money for the weeks that the customer does not use.
- **Refund fee:** 10 euros, which the shop keeps for its work.

## Technical design

The engineers build the system in the programming language of the online shop.

### Components

| Component | Description |
|---|---|
| API gateway | receives each request from the online shop and sends it to the service that can answer it |
| Account service | keeps the account of each customer |
| Rental service | handles the start and the return of an instrument |
| Payment service | asks the payment company for the money |

### Data model

| Table | Description |
|---|---|
| `rentals` | 1 row for each rental |
| `rental_lines` | 1 row for each accessory of a rental |
| `customers` | 1 row for each person who rents |
