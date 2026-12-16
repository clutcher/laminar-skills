# Plan: deliver in the part of the day that the customer chose

A customer now chooses at checkout when the goods may arrive: in the morning, in the afternoon or in the evening. The packers read the choice on the packing list, because they pack the goods for the morning first. The customer reads it on the tracking page.

## Changes

1. `ShipmentCreationService#createShipment` also takes the chosen part of the day, and the shop keeps it.
2. Each line of `PackingListService#writePackingList` also shows the chosen part of the day, and the lines for the morning stand first, then the afternoon, then the evening.
3. `TrackingPageService#writeTrackingText` also shows the chosen part of the day.
4. Tests: a choice that both the packing list and the tracking page show, and the order of the packing list with 1 line for each part of the day.
