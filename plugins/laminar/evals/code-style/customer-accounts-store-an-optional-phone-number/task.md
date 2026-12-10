Let customers of the shop leave a phone number for questions about a delivery:

- The phone number is optional. A customer may set it, change it or remove it in the account settings, and the settings show it where it is set.
- It is stored in a new column `phone_number VARCHAR(30)` of the table `customer_account`, which may be empty. Add the Flyway script.
- A phone number holds only digits, spaces and a leading plus sign, at most 30 characters; any other value is rejected with a reason the caller can show.
- Write the tests you consider right.
