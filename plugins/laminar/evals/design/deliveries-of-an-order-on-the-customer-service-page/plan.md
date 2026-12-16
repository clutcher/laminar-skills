# Plan: show the deliveries of an order to customer service

A customer calls and asks where the goods are. The customer service page reads the order through the query `order` of the schema, and it now also lists the deliveries of the order, because the shop can send 1 order in several packages. For each one, the page shows its number, its state and the day it left the shop, empty while it waits. It also shows who brings it, the phone number for a claim and the time of the last pickup of the day, so the employee can tell the customer whom to call.

## Changes

1. The type `Order` of `src/main/resources/graphql/shop.graphqls` gets the list that the page reads, with everything that the page shows.
2. Answer the list from `ShipmentRepository#findShipmentsOfOrder`.
3. Tests: an order sent in 2 packages with 2 carriers, 1 that waits, and an order with nothing sent yet.
