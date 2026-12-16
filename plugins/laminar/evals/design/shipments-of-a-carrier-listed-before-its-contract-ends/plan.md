# Plan: list the shipments of a carrier before its contract ends

A clerk ends the contract with a carrier at the contract desk. Before that, the clerk calls the carrier and goes through its shipments 1 by 1, so the desk lists them.

## Changes

1. Add a query to `PickupQueueRepository` that reads each row of the table `pickup_queue` of 1 carrier, the oldest booking first.
2. Add a method to `CarrierContractDesk` that gives the clerk these shipments for the id of a carrier.
3. Tests: a carrier with 2 shipments gives both, the oldest booking first; a carrier with no shipment gives an empty list; a shipment of another carrier stays out.
