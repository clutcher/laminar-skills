# order-total-that-reads-the-database

## Simplicity

### Production code

1. Method `OrderPlacementService#placeOrder`
   - Unnamed Part Failure
   - Details: `double subtotal = 0;`, `for (LineItem item : cart.getLineItems())`, `isPremium`, `double total = subtotal - discount;`
