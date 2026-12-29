# air-shipping-rule-on-the-product

## Simplicity

### Production code

1. Class `Product`
   - Unnamed Part Failure
   - Also accepted on: Method `Product#canShipByAir`
   - Details: `canShipByAir`
   - Details: `if (specialConditions.contains(SpecialCondition.HAZARDOUS))`, `if (specialConditions.contains(SpecialCondition.LOOSE_LITHIUM_BATTERY))`, `return weightGrams <= 30_000;`
