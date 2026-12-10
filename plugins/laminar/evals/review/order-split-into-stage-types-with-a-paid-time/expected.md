# order-split-into-stage-types-with-a-paid-time

## Design

### Production code

1. Class `PaidOrder`
   - Type per Variant
   - Also accepted on: Class `PlacedOrder` or Class `Order`

## Must not appear

Class `Order`, Exclude Illegal States
Class `PlacedOrder`, Exclude Illegal States
Class `PaidOrder`, Exclude Illegal States
