# Plan: show customer service each time the carrier stood at the door

A customer calls and says that nobody came. The carrier tells the shop each time its driver stood at the door with a shipment: when that was, and how it ended, which is handed over, nobody at home or refused. A shipment can have several of these attempts. The customer service page reads the order through the query `order` of the schema, and it now also lists the shipments of the order with their status and, for each shipment, its delivery attempts, oldest first.

## Changes

1. Add the operation that the carrier calls for each delivery attempt, with the id of the shipment, the time and how it ended. The shop keeps each attempt. The store of the attempts is a new repository interface.
2. The type `Order` of `src/main/resources/graphql/shop.graphqls` gets the list of its shipments, and each shipment gets the list of its delivery attempts.
3. Answer the shipments from `ShipmentRepository#findShipmentsOfOrder`.
4. Tests: a shipment with 2 attempts, the second handed over, and a shipment with none.
