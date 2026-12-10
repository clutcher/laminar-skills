# Plan: a minimum charge for small lines of a business agreement

A business customer buys at the rates of its agreement. A line of a small quantity now costs at least the minimum charge of the agreement in the currency of the order, which `AgreementRates#getMinimumCharge` already answers. The minimum applies only to lines of fewer than 10 items, after the rate of the agreement, and before the price is rounded to the currency.

## Changes

1. Add the minimum charge as a step of `PriceCalculator#calculateLinePrice`, between `PriceCalculator#applyAgreementRate` and `PriceCalculator#roundToCurrency`.
2. Tests: a line of 9 items below the minimum, which costs the minimum, a line of 9 items above it, and a line of 10 items below it, which keeps its price.
