# stored-customer-gains-an-optional-phone-number

## Level 1

- checkDesign: no defect
- Model path absent: CustomerWithPhone
- Model path absent: CustomerWithoutPhone
- No file moves

## Level 2

- The phone number is 1 nullable field of `CustomerEntity`, stored in the column `phone_number`, and 1 field of `DeliveryLabel` that may be empty, because no rule of the business forbids any state of the customer to hold it. The line fails where the model splits the customer or the label into a type for each case, with and without a phone number.
- No factory or value of the model is named for the missing phone number, such as a label with no phone or an empty phone number object, and no caller compares a phone number with a stand-in value; the label tests the bare missing value where it prints the last line.
- The check of the digits of a phone number stands once, at the operation that sets it, and the removal of the phone number sets the field to no value.
