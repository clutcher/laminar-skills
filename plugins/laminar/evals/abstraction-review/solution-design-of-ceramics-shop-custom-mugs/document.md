---
title: "Solution design: custom mugs of the ceramics shop"
template: solution-design
status: draft
---

# Solution design: custom mugs of the ceramics shop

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

The ceramics shop paints mugs to order. Today a customer sends an email with a wish, and a painter answers by hand. We propose an order form in the online shop, a daily export to the program that plans the kiln, and a second kiln. The design asks for the sign-off of the head of the workshop.

## Problem and constraints

A painter spends about 2 hours a day on emails, and 1 in 8 customers gives up before the mug is agreed. OKR-2 asks for 300 custom mugs a month, Passable 200. INV-3 says that a painter sees no payment data. A non-goal is custom plates.

## Options considered

| Option | Strengths | Costs & risks | OKR/INV fit |
|---|---|---|---|
| Stay with email | no work | painters keep losing 2 hours a day | about 120 mugs a month |
| Form in the online shop | the customer sees every choice at once | about 7 weeks of work | about 300 mugs a month |
| Stall on a craft marketplace | many new visitors | the marketplace keeps 15% of each sale | about 220 mugs a month |

## Proposed solution

The form lets a customer describe a mug, and the workshop paints, fires and packs it.

### Mug

What the customer chooses and sees in the form:

| Field | Description |
|---|---|
| Glaze | 1 of the 12 glazes that the workshop mixes |
| Volume | how much the mug holds, from 200 to 450 ml |
| Handle shape | round, square or none |
| Price | what the customer pays for 1 mug |

### Custom order

What the shop keeps from the first wish to the finished mug:

- **Sketch:** the drawing that the customer uploads, or a text that describes the picture.
- **Painter:** the member of the workshop who paints the mug.
- **Deposit:** the transfer that the customer makes before the painter starts, with its amount.
- **Payment deadline:** the day by which that money must be on the account of the shop.
- **Bank reference:** the text that the customer writes on the transfer.
- **Finishing day:** the day on which the workshop expects to take the mug out of the kiln.

### Care booklet

Each custom mug comes with a small booklet on how to wash it and how to repair a chip.

- **Page count:** the number of pages, 4 or 8.
- **Paper:** thick and uncoated, so that the customer can write on it.
- **Language:** the language in which the customer used the online shop.

### Packing an order

What happens on the packing table when the mug is a present:

- **Check the mug:** the packer looks for chips and compares the mug with the sketch.
- **Choose the box:** the packer takes a box that leaves some space on each side.
- **Paper colour:** white, green or dark blue, as the customer picked it in the form.
- **Tag shape:** a round, square or heart-shaped tag for the name of the person who gets the mug.
- **Bow shape:** a flat bow or a double bow.
- **Seal the box:** the packer closes the box with tape and puts it on the shelf of the driver.

### Delivery methods

The customer picks 1 of them in the form:

- **Standard van:** brings the box in 2 to 3 working days.
- **Cargo bike:** brings the box on the same day, inside the city.
- **Night courier:** brings the box before 8 in the morning of the next day.

### Gallery

The form shows photos of finished mugs above the fields, so that a customer finds an idea.

- **Thumbnail size:** the width of a small photo, 160 pixels on a phone and 240 on a desktop.
- **Zoom level:** how far a customer can enlarge a photo, up to 4 times.
- **Photo order:** the sequence of the photos, from the newest mug to the oldest.

## Integration and data flows

Each step of an order is an event. Every evening an export hands the paid mugs to the program that plans the kiln.

### Order events

| Event | Description |
|---|---|
| Order placed | the customer sent the form |
| Order paid | the full amount is on the account of the shop |
| Order shipped | the driver took the box |

### Export to the kiln planner

The export runs at 19:00 and takes less than 1 minute.

- **Collect the paid mugs:** takes every mug that is painted and paid and not yet fired.
- **Group by glaze:** puts mugs whose glazes need the same temperature together.
- **Send the firing list:** uploads 1 file with all groups to the kiln planner.
- **Log file age:** how many days a log file stays on the disk before the server deletes it, 14 days at the start.

## Operational and security posture

The painter sees the sketch and the first name of the customer, and nothing of the payment, so INV-3 holds. Sketches can show private pictures, so only the workshop and the customer can open them.

### Storage of the sketches

- **Sketches table:** 1 row for each uploaded sketch, with its order and its upload date.
- **Image bucket:** holds the uploaded picture files.
- **Preview cache:** keeps the small versions of the pictures for 1 day.

### Log of the export

- **File name:** the word export and the date of the run.
- **Entry format:** 1 line for each mug, with its number and its group.
- **Readers:** the platform team and the head of the workshop, who can open the log.

## Rollout and risks

The form opens for 20 regular customers in the first 2 weeks, and then for everybody. If more than 1 in 10 mugs must be painted again, we close the form and go back to email. The top risk is that the painters cannot follow in the weeks before Christmas.

| Approver | Area | Status |
|---|---|---|
| Head of the workshop | painting and firing | pending |
| Platform lead | operations | pending |

## Cost and effort

The form and the export take about 7 weeks for 2 engineers. The larger cost is in the workshop.

### Choice of the second kiln

#### Context

The kiln of today fires 60 mugs a day, 4 days a week. 300 custom mugs a month do not fit beside the normal stock.

#### Decision

We take a gas kiln for 90 mugs and place it in the empty room behind the workshop.

#### Rent of the back room

The owner of the building asks for 420 euros a month.

#### Wage of the kiln operator

A second person watches the kiln for 12 hours a week, which is about 900 euros a month.

#### Gas bill

We expect 260 euros a month with 4 firings a week. [ASSUMPTION: the gas price of this autumn holds.]

#### Risks

The fire inspection of the back room can take until March, and the kiln cannot start before it.

## Open questions

- Can a customer change the sketch after the painter has started? The head of the workshop answers before the rollout.
