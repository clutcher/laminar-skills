Show on the product page of the shop whether the product can be bought now:

- Ask the warehouse service for the stock of the product with `WarehouseClient#fetchStock`. A quantity on hand above 0 means the product is in stock, and 0 means it is out of stock.
- The warehouse service sends no quantity on hand for a product it has no stock data for, such as a product that was never stored there. The product page then says that the availability is not known.
- The product page shows 1 of these 3 answers. Write the tests you consider right.
