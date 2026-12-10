Add a command to the shop order tools that prints the orders placed on 1 day:

- It is run as `python -m shop.print_orders_of_day <export file> <day>`, with the day as `YYYY-MM-DD`.
- It reads the orders of the export file and prints 1 line of JSON for each order placed on that day, with the keys `orderId`, `customerEmail`, `total` as a text with 2 decimals, and `placedAt` in ISO 8601.
- Write the tests you consider right.
