# Plan: refuse a parcel over the weight limit of the carrier

The carrier takes no parcel that weighs more than 31.5 kilos. The dispatch desk now refuses such a parcel before it books a pickup, so the packers can split it.

## Changes

1. In `DispatchDesk#handOverParcel`, refuse a parcel whose weight is above 31500 grams with `ParcelTooHeavyException`, before `CarrierClient#bookPickup` is called.
2. Add `src/main/java/com/example/shop/dispatch/ParcelTooHeavyException.java`.
3. Tests: a parcel of 31500 grams that is handed over, and a parcel of 31501 grams that is refused with no pickup booked.
