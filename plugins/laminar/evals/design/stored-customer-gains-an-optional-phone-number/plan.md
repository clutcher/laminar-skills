# Plan: an optional phone number for the courier

A customer may give a phone number in the profile, so the courier can call before a delivery. Many customers give none, and a customer may remove it again at any time. Where the customer gave a phone number, the delivery label prints it on a last line; where not, the label stays as it is today.

## Changes

1. Store the phone number in a new nullable column `phone_number` of the table `customer`, through `CustomerEntity`.
2. Add to `CustomerProfileService` the operation that sets the phone number of a customer and the operation that removes it. A phone number that is not 6 to 15 digits, with an optional leading plus, is refused with `InvalidPhoneNumberException`.
3. Give `DeliveryLabel` the phone number, and let `DeliveryLabel#formatLabelText` print it on a last line where it is given.
4. Tests: a phone number set and removed, a phone number refused, and a label with and without a phone number.
