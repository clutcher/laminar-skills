Let the shop save the price of a product, and keep a history of every change of a price for the back office:

- Add `PriceList#savePrice(String productId, BigDecimal newAmount, Currency currency)`, which saves the new price of a product, valid from today.
- Saving a price and removing a price each add 1 entry to the price history. A first price: `Price changed from no price to 21.50 EUR`. A new price: `Price changed from 19.90 EUR (since 2026-03-03) to 21.50 EUR`. A removed price: `Price changed from 19.90 EUR (since 2026-03-03) to no price`.
- Removing the price of a product that has no price does nothing.
- Write the tests you consider right.
