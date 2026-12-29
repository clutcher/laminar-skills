# guard-run-left-among-order-steps

## Simplicity

### Production code

1. Method `OrderProcessingService#processOrder`
   - Unnamed Part Failure
   - Details: `if (order == null)`, `if (!order.hasLineItems())`, `if (order.getCustomer() == null)`, `if (!order.getPayment().isValid())`
