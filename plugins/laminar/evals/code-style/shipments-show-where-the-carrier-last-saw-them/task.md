Show customers where their shipment is:

- Once an hour, the shop asks the carrier library for the latest scan of each shipment that is handed over and not yet delivered. A scan that says delivered makes the shipment delivered.
- The shipment endpoint also shows the city and the time of the latest scan, and neither while the carrier has not scanned the shipment.
- Each call of the library must pass the resume key that its last answer for that shipment gave, also after a restart of the shop.
- When the library fails 5 times in a row for 1 shipment, the shop stops asking for it. An answer sets the count back to 0.
- Write the tests you consider right.
