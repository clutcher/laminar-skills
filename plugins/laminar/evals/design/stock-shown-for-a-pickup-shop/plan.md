# Plan: show the stock of the shop chosen for pickup

A customer may pick up an order at 1 of the shops of the chain. The product page now shows how many items of the product the shop the customer chose for pickup holds, and beside it how many all shops of the chain hold together, so the customer sees whether another shop has the product. Where the chosen shop holds none of the product, the page says that the product is not at this shop.

## Changes

1. Add the operation that the product page calls with the id of the product and the id of the chosen shop, in the package `com.example.shop.stock`. It returns the quantity at the chosen shop and the quantity of all shops together, read with `StockRepository#findStockLevelsOfProduct`.
2. The product page shows that the product is not at this shop where the quantity at the chosen shop is 0.
3. Tests: a product held by the chosen shop and by another shop, a product held only by another shop, and a product that no shop holds.
