---
title: "API design: bookings and repairs of the bicycle workshop"
template: api-design
status: draft
---

# API design: bookings and repairs of the bicycle workshop

## Table of Contents

- [Consumers and use cases](#consumers-and-use-cases)
- [Auth, tenancy and rate limits](#auth-tenancy-and-rate-limits)
- [Resources, endpoints and events](#resources-endpoints-and-events)
- [Errors and edge cases](#errors-and-edge-cases)
- [Versioning and lifecycle](#versioning-and-lifecycle)
- [Contract testing and sandbox](#contract-testing-and-sandbox)
- [Open questions](#open-questions)

## Consumers and use cases

The workshop has 6 branches. 2 programs use the API: the phone app of the customers and the wall screen in each branch, which shows the mechanics what comes next.

- **Phone app:** a customer opens the list of their repairs. The app reads the ids of the repairs from `GET /v1/customers/{id}/repair-ids`, and then it calls `GET /v1/repairs?ids=` once for each id. A customer with a bicycle club has up to 60 repairs in the list.
- **Wall screen:** the screen calls `GET /v1/bookings?day=` every 5 minutes and shows all bookings of its branch on that day.

## Auth, tenancy and rate limits

The phone app sends the token of the customer, and a wall screen sends the key of its branch. A key reads only the bookings of its branch.

## Resources, endpoints and events

### Receipts

The workshop prints the receipt when the customer picks the bicycle up. The app shows the same receipt.

```http
GET /v1/receipts/{number}

HTTP/1.1 200 OK
Content-Type: application/json

{
  "number": "rc-5512",
  "repairId": "rep-204",
  "total": 8450,
  "paidOn": "2027-03-14",
  "cardBrand": "Visa",
  "cardLastDigits": "0042",
  "cardExpiresOn": "2029-08"
}
```

### Offers

Before a large repair, the workshop sends an offer, and the customer accepts it in the app.

`GET /v1/offers/{number}` answers:

```json
{
  "number": "of-310",
  "repairId": "rep-204",
  "total": 21900,
  "validUntil": "2027-03-20",
  "note": "The frame has a small crack, so we would change the fork too."
}
```

### Bookings and repairs

The contract below is the part of the file `workshop-api.yaml` that changes with this design.

```yaml
openapi: 3.0.3
info:
  title: Workshop API
  version: "1.4"
paths:
  /v1/bookings:
    get:
      summary: Lists the bookings of 1 day
      parameters:
        - name: day
          in: query
          required: true
          schema:
            type: string
            format: date
      responses:
        "200":
          description: The key gets all bookings of its branch on that day, and an empty list where nobody booked
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/Booking"
  /v1/repairs:
    get:
      summary: Lists the repairs with the given ids
      parameters:
        - name: ids
          in: query
          required: true
          description: 1 to 100 ids of repairs, with a comma between 2 ids
          schema:
            type: string
      responses:
        "200":
          description: The repairs with these ids
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/Repair"
  /v1/repairs/{id}/pickup-messages:
    post:
      summary: Tells the customer by text message that the bicycle is ready
      responses:
        "200":
          description: The customer was told. The API gives this answer also where the text message service refused the message.
components:
  schemas:
    Booking:
      type: object
      properties:
        id:
          type: string
        day:
          type: string
          format: date
        work:
          type: string
          description: What the workshop shall do, in the words of the customer
        state:
          $ref: "#/components/schemas/BookingState"
        street:
          type: string
          description: Where the van fetches the bicycle
        houseNumber:
          type: string
        postcode:
          type: string
        town:
          type: string
    BookingState:
      type: string
      description: How far the booking is
      enum: [requested, confirmed, cancelled, missed]
    Repair:
      type: object
      properties:
        id:
          type: string
        bookingId:
          type: string
        state:
          $ref: "#/components/schemas/RepairState"
        readyOn:
          type: string
          format: date
    RepairState:
      type: string
      description: How far the work on the bicycle is
      enum: [waiting, in_work, ready, invoice_unpaid]
    BranchAddress:
      type: object
      description: The address of a branch of the workshop
      properties:
        street:
          type: string
        houseNumber:
          type: string
        postcode:
          type: string
        town:
          type: string
```

## Errors and edge cases

Every error has the same body, with a code and a text for the customer.

| Case | Answer |
|---|---|
| The receipt number does not exist | 404 with the code `receipt-not-found` |
| The day of a booking is in the past | 422 with the code `day-is-over` |
| The key belongs to another branch | 403 with the code `other-branch` |

## Versioning and lifecycle

The version stands in the path. A new field is no breaking change. The old version stays for 6 months after a new one starts.

## Contract testing and sandbox

The sandbox has the same endpoints and no real customer. Each night a test run compares the answers of the sandbox with `workshop-api.yaml`.

`GET /sandbox/v1/runs/{number}` answers with the result of a test run:

```json
{
  "number": "run-77",
  "startedAt": "2027-03-14T02:00:00Z",
  "endedAt": "2027-03-14T02:04:10Z",
  "failedChecks": 2,
  "mailServer": "mail.sandbox.example",
  "mailPort": 587,
  "mailSender": "tests@sandbox.example"
}
```

`GET /sandbox/v1/customers/{id}` answers with a customer of the sandbox:

```json
{
  "id": "cus-1",
  "name": "Test customer 1",
  "email": "one@sandbox.example",
  "phone": "+00 000 0001"
}
```

## Open questions

- Does a branch want a message when a customer cancels a booking? The branch leads answer before version 1.5.
