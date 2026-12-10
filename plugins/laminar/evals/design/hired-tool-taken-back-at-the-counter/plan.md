# Plan: take back a hired tool at the counter

When a customer brings a hired tool back, the counter records the day it came back and the condition of the tool: good or damaged. A rental that came back cannot be taken back a second time. The list of the rentals of a customer shows the day each one came back, empty while the tool is still out, and a damaged tool is listed with its condition so the workshop can repair it.

## Changes

1. Add to `RentalCounterService` the operation that takes back the tool of a rental, by the id of the rental and the condition. It reads the rental with `RentalRepository#getRental`, records today and the condition, and saves it. A rental that already came back is refused with `RentalAlreadyBackException`.
2. Add the operation that lists the rentals of a customer with the day each came back and its condition, through `RentalRepository#findRentalsOfCustomer`.
3. Add the operation that lists the rentals whose tool came back damaged, for the workshop.
4. Tests: a tool taken back in good condition, a tool taken back damaged and listed for the workshop, a second take-back that is refused, and the list of a customer with 1 rental out and 1 back.
