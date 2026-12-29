# confirmation-built-inline-from-order-fields

## Simplicity

### Production code

1. Method `OrderConfirmationService#sendOrderConfirmation`
   - Unnamed Part Failure
   - Details: `getCustomer`, `getCustomer`, `getShippingAddress`, `getShippingAddress`, `getShippingAddress`, `getItems`, `mapToDouble`, `sum`, `String address = street + ", " + city + ", " + country;`

## Must not appear

Method `OrderConfirmationService#sendOrderConfirmation`, Prediction Failure
