# Plan: the weight of a parcel for 3 carrier rules

The shop now ships with 3 carriers, and each needs the weight of a parcel in its own unit. The shop keeps the weight in grams, as today.

1. The parcel label of the post prints the weight in kilos with 1 decimal, rounded up, such as 2.4 kg for 2301 grams.
2. The express carrier prices a parcel by its band in pounds: up to 2 pounds is band A, up to 10 pounds is band B, and anything heavier is band C. 1 pound is 453.592 grams.
3. The freight carrier charges 0.90 euros for each kilo it starts, so 2301 grams costs 3 kilos.

## Changes

1. Add the text of the post label to `src/main/java/com/example/shop/dispatch/PostLabel.java`, with the order id and the weight.
2. Add the band of the express carrier to `src/main/java/com/example/shop/dispatch/ExpressPriceBand.java`.
3. Add the charge of the freight carrier to `src/main/java/com/example/shop/dispatch/FreightCharge.java`.
4. Tests: for each rule, a parcel at the edge of each step, such as 907 and 908 grams for the express bands.
